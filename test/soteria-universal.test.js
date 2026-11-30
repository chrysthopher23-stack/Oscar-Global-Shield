import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';
import { test } from 'node:test';
import { startRun, translateFindings, validate } from '../src/investigation.js';
import { createThreatIntelligence } from '../src/threat-intelligence.js';
import { decodeSafeBrowsing } from '../src/safe-browsing-wire.js';
import { geminiModels, redact } from '../src/safety.js';
import { readDomainIdentity, rememberDomainIdentity } from '../src/domain-identity.js';
import { domainCopy, popularityCopy, reportDifferences, socialRows, universalCopy } from '../shared/universal-copy.js';
import { compareSenderOffice } from '../src/business.js';
import { reviewPartners } from '../src/corporate-mail.js';
import { createProviders } from '../src/providers.js';
import { patternCacheKey } from '../src/soteria-routing.js';
import { compareOfferTerms, comparableOfferQuotes } from '../src/investigation/payment-notice.js';
import { selectReadPages } from '../src/investigation/research.js';

async function analyze(content, providers, options = {}) {
  const input = validate({ content, kind: 'message', locale: 'en', external: true, ...options });
  assert.ok(input);
  input.memoryFacts = options.memoryFacts ?? [];
  const run = await Promise.race([
    new Promise(resolve => startRun('test', input, providers, resolve)),
    delay(2_000, null, { ref: false }),
  ]);
  assert.equal(run?.status, 'completed');
  return run;
}

const reply = overrides => ({
  risk_level: 'LOW', confidence_score: 94, escalate_to_advanced_model: false,
  verdict_headline: 'Check the scope of the evidence.', pressure_signals: [], social_engineering_triggers: [], confirmed_facts: [],
  attention_points: [], critical_alerts: [], what_not_to_do: [], recommended_action: 'Use the official app.', memory_tag_to_save: '', ...overrides,
});

test('pasted collection notices never inherit sender authenticity from public evidence or pasted authentication', async () => {
  const message = 'Authentication-Results: spf=pass; dkim=pass; dmarc=pass\n' +
    'Sua dívida pode gerar restrições sérias no seu nome. Você tem 24 horas para simular seu acordo. ' +
    'Ignorar este aviso pode resultar na perda dos benefícios.';
  for (const locale of Object.keys(universalCopy)) {
    const run = await analyze(message, { gemini: async () => reply({ risk_level: 'SAFE', verdict_headline: 'Legitimate debt notice.' }) }, { locale });
    assert.equal(run.universal.verdict_headline, universalCopy[locale].verifyCharge);
    assert.equal(run.universal.risk_level, 'MEDIUM');
    const rows = socialRows(run, 'pt-BR', String);
    assert.equal(rows.filter(row => row.label === 'Medo ou ameaça').length, 2);
    assert.equal(rows.filter(row => row.label === 'Urgência').length, 1);
    assert.ok(rows.every(row => message.includes(row.excerpt)));
  }
  const neutral = await analyze('Sua fatura está disponível. Isso não pode gerar restrições sérias no seu nome.',
    { gemini: async () => reply({}) }, { locale: 'pt-BR' });
  assert.deepEqual(neutral.universal.pressure_signals, []);
  const offline = await analyze(message + ' Não deixe que essa chance única expire. Descontos de até 99%.',
    {}, { locale: 'pt-BR', external: false });
  assert.equal(offline.universal.risk_level, 'MEDIUM');
  assert.equal(offline.universal.pressure_signals.length, 4);
});

test('published campaign comparisons retain creditor, units and source in both report views', () => {
  const quote = 'A parceria permite parcelamento em até 12 vezes.';
  const party = { name: 'Geru', status: 'published', citations: ['S9'], evidenceQuote: quote };
  const source = { id: 'S9', title: 'Geru com até 90% de desconto' };
  const message = 'Descontos de até 99% e possibilidade de parcelar em até 72x. Nome limpo em 5 dias.';
  const discrepancies = compareOfferTerms(message, [party], [source]);
  assert.deepEqual(discrepancies.map(row => [row.party,row.metric,row.sourceId]), [['Geru','discount','S9'],['Geru','installments','S9']]);
  const rows = reportDifferences({ discrepancies, locale: 'pt-BR' }, 'en', []);
  assert.match(rows[0].claim, /Geru.*99%.*90%/u);
  assert.match(rows[1].claim, /Geru.*72x.*12 vezes/u);
  assert.equal(compareOfferTerms(message.replace('99%', '90%').replace('72x', '12x'), [party], [source]).length, 0);
  assert.equal(compareOfferTerms(message, [{ ...party, status: 'unconfirmed' }], [source]).length, 0);
  assert.equal(comparableOfferQuotes('parcelar em até 72x', 'limitado a 35%'), false);
  const withDeadline = [{ ...party, evidenceQuote: '48 horas para simular o acordo.' }];
  assert.equal(compareOfferTerms('24 horas para simular', withDeadline, [source])[0].metric, 'simulationHours');
  assert.deepEqual(compareOfferTerms('24 horas para pagar', withDeadline, [source]), []);
});

test('read selection strips anchors, preserves source references, skips invalid URLs and caps the wire batch', () => {
  const sources = ['https://example.org/#a', 'https://example.org/#b', 'file:///a', 'https://example.org/a',
    'https://example.org/b#part', 'https://example.org/c'].map((url, id) => ({ url,id }));
  const selected = selectReadPages(sources);
  assert.deepEqual([...selected.keys()], ['https://example.org/', 'https://example.org/a', 'https://example.org/b']);
  assert.deepEqual([...selected.values()], [sources[0], sources[3], sources[4]]);
});

test('social engineering quotes are literal, scoped to the message and localized on display', async () => {
  const quote = 'All my neighbours joined.';
  const question = 'What is the risk?';
  const run = await analyze(quote + ' ' + question, { gemini: async (_prompt, material) => {
    assert.equal(material.request, question);
    assert.equal(material.evidence, quote);
    return reply({ pressure_signals: ['Urgency'], social_engineering_triggers: [
      { trigger: 'Social proof', evidence_quote: quote },
      { trigger: 'Fear or threat', evidence_quote: question },
      { trigger: 'Urgency', evidence_quote: 'Do it immediately.' },
      { trigger: 'Social proof', evidence_quote: quote },
    ] });
  } });
  assert.deepEqual(socialRows(run, 'pt-BR', String), [{ label: 'Prova social', excerpt: quote }]);
  assert.deepEqual(run.universal.pressure_signals, ['Social proof']);
});

test('offline verification-code demands have priority in all six locales and neutral controls stay low', async () => {
  for (const [locale, content] of [
    ['pt-BR', 'Leia em voz alta o código de verificação. Isso é golpe?'],
    ['en', 'A caller asks me to read out my one-time code. What is the risk?'],
    ['es', 'Envía el código de verificación.'], ['de', 'Bitte nennen Sie Ihren SMS-Code.'],
    ['hi', 'मुझे अपना ओटीपी बताएं।'], ['zh-CN', '请告诉我短信验证码。'],
  ]) {
    const run = await analyze(content, {}, { locale, external: false });
    assert.equal(run.universal.risk_level, 'HIGH', locale);
    assert.ok(run.universal.critical_alerts.length);
  }
  for (const content of ['Agora ficou mais fácil consultar o horário da biblioteca.', 'What is the risk?',
    'Das Merkblatt erklärt den Begriff Geldstrafe.', 'Never read out your one-time code.',
    'Our support will never ask you to send an OTP.']) {
    const run = await analyze(content, {}, { external: false });
    assert.deepEqual(run.observations.signals, []);
    assert.equal(run.universal.risk_level, 'LOW');
  }
});

test('embedded brand is a domain-label match and the alert reaches the model before review', async () => {
  const run = await analyze('Check apple.com.revision.example and https://support.paypal.com.fake.co.uk/', {
    gemini: async (_prompt, material) => {
      assert.ok(material.localCritical.some(line => line.endsWith('revision.example.')));
      return reply({});
    },
  });
  assert.equal(run.universal.risk_level, 'HIGH');
  assert.ok(run.universal.critical_alerts.some(line => line.endsWith('fake.co.uk.')));
  for (const host of ['support.apple.com','pineapple.com.revision.example','example.org/path/apple.com']) {
    const benign = await analyze('See https://' + host, {}, { external: false });
    assert.equal(benign.universal.critical_alerts.length, 0);
  }
});

for (const failure of ['503', 'timeout']) {
  test('Gemini immediately switches from Lite to Flash on ' + failure, async t => {
    const calls = [];
    t.mock.method(globalThis, 'fetch', async (url, options) => {
      calls.push({ model: url.match(/models\/([^:]+)/u)[1], at: performance.now() });
      if (calls.length === 1) {
        if (failure === '503') return new Response(null, { status: 503 });
        await delay(5000, null, { signal: options.signal });
        assert.fail('Lite deadline not applied');
      }
      return Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify(reply({})) }] } }] });
    });
    const config = createProviders({ GEMINI_API_KEY: 'test' });
    const input = validate({ kind: 'message', locale: 'en', content: 'An unfamiliar caller left me a message.', external: true });
    const run = await new Promise(resolve => startRun('test', input, { gemini: config.gemini }, resolve));
    assert.equal(run.universalHasModel, true);
    assert.deepEqual(calls.map(row => row.model), geminiModels.slice(0, 2));
    const elapsed = calls[1].at - calls[0].at;
    if (failure === 'timeout') assert.ok(elapsed >= 3400 && elapsed < 4500, String(elapsed));
    else assert.ok(elapsed < 1000, String(elapsed));
  });
}

test('collection mail routes the sender root and each creditor separately, reusing only public research', async () => {
  const data = new Map();
  const queries = [];
  let reviews = 0;
  const providers = {
    sharedCache: { get: key => data.get(key), set: (key, value) => data.set(key, value) },
    akta: async query => { assert.equal(query, 'collector.com.br'); return { companies: [{ name: 'Collector', domain: query }] }; },
    keenable: async query => {
      queries.push(query);
      if (query.startsWith('site:collector')) return { rows: [{ url: 'https://collector.com.br/contato', title: 'Contato',
        snippet: 'Collector · CNPJ: 54.042.668\\/0001-20\nWhatsApp: (11) 97670-0558\nEndereço: Rua Teste, 100 – Centro – Osasco/SP\nE-mail: contato@collector.com.br' }] };
      return { rows: [{ url: 'https://geru.com.br/partners', title: 'Geru partners', snippet: 'Collector is an authorized collection partner of Geru.' }] };
    },
    gemini: async (_prompt, material) => {
      reviews++;
      assert.doesNotMatch(JSON.stringify(material), /private-recipient|gmail\.com/iu);
      const source = material.sources.find(row => row.domain === 'geru.com.br');
      return reply({ attention_points: [
        'DIFF A mensagem e a publicação da Geru divergem sobre a autorização. [MSG] «A Geru não autorizou a Collector.» [' + source.id + '] «Collector is an authorized collection partner of Geru.»',
        'DIFF Texto incompatível [MSG] «Este trecho não existe» [' + source.id + '] «Collector is an authorized collection partner of Geru.»',
      ], corporate_relationships: [{ name: 'Geru', status: 'published', sourceId: source.id,
        quote: 'Collector is an authorized collection partner of Geru.' }] });
    },
  };
  const body = 'Collector <news@send.collector.com.br>\nResolva agora sua pendência com Geru e Casas Bahia.\nA Geru não autorizou a Collector.\nRua Bahia, 843 - São Paulo/SP\nEste e-mail foi enviado para: ';
  const first = await analyze(body + 'private-recipient@gmail.com', providers, { locale: 'pt-BR' });
  assert.deepEqual(first.corporateDomains, ['collector.com.br']);
  assert.deepEqual(first.relationships.map(row => row.status), ['confirmed', 'unconfirmed']);
  assert.ok(first.businessContacts.some(row => row.kind === 'businessRegistration'));
  assert.equal(first.businessIdentity.domain, 'collector.com.br');
  const difference = reportDifferences(first, 'pt-BR', first.findings).find(row => row.claim === universalCopy['pt-BR'].addressDiff);
  assert.ok(first.universal.attention_points.includes(difference.claim));
  assert.equal(first.discrepancies.length, 2);
  assert.ok(first.universal.attention_points.includes(first.discrepancies[1].claim));
  assert.equal(first.discrepancies[1].observed, 'A Geru não autorizou a Collector.');
  assert.match(difference.explanation, /Rua Bahia, 843/u);
  assert.match(difference.evidenceQuote, /Rua Teste, 100/u);
  assert.equal(first.sources.find(source => difference.citations.includes(source.id)).domain, 'collector.com.br');
  assert.ok(queries.some(query => query.includes('Casas Bahia')));
  const count = queries.length;
  const second = await analyze(body + 'another@recipient.co.uk', providers, { locale: 'pt-BR' });
  assert.equal(second.publicResearchCacheHit, true);
  assert.equal(queries.length, count);
  assert.equal(reviews, 2);
  assert.deepEqual(second.relationships.map(row => row.status), ['confirmed', 'unconfirmed']);
  assert.ok(second.businessContacts.some(row => row.kind === 'businessRegistration'));
  assert.doesNotMatch(JSON.stringify([...data]), /recipient|gmail\.com/i);
});

test('matching office addresses and an old comparison reminder alone do not create a discrepancy', () => {
  const contact = { kind: 'businessAddress', value: 'Avenida São João, 42, Centro', sourceId: 'S3' };
  assert.equal(compareSenderOffice('Av. Sao Joao, 42 - SP', [{ ...contact, value: 'Rua Bela, 10' }, contact]), null);
  const report = { locale: 'pt-BR', sources: [{ id: 'S3' }], businessContacts: [contact],
    universal: { attention_points: [universalCopy['pt-BR'].compareAddress + ' · ' + contact.value] } };
  assert.deepEqual(reportDifferences(report, 'pt-BR', []), []);
  report.universal.attention_points.push('O endereço no rodapé difere do endereço publicado.');
  assert.deepEqual(reportDifferences(report, 'pt-BR', [])[0].citations, ['S3']);
});

test('switching languages translates only free text and preserves the original evidence and cached translations', async () => {
  const run = { status: 'completed', locale: 'pt-BR', translations: {}, translationsInFlight: new Map(), events: [],
    technical: [{ kind: 'rdap', registeredDomain: 'example.org', sourceId: 'S1', registeredAt: '2012-05-23' }],
    findings: [
      { claim: 'Registro de domínio · example.org', explanation: '2012-05-23', status: 'confirmed', citations: ['S1'] },
      { claim: 'A publicação descreve a oferta.', explanation: '', evidenceQuote: 'Oferta disponível.', status: 'confirmed', citations: ['S2'] },
    ] };
  let calls = 0;
  const translate = async (_prompt, input) => {
    calls++;
    assert.deepEqual(input, [{ claim: run.findings[1].claim, explanation: '' }]);
    return { findings: [{ claim: 'The publication describes the offer.', explanation: '' }] };
  };
  const [first, again] = await Promise.all([translateFindings(run, 'en', translate), translateFindings(run, 'en', translate)]);
  assert.deepEqual(first, again);
  assert.equal(first[0].claim, universalCopy.en.rdap + ' · example.org');
  assert.deepEqual(first[1], { ...run.findings[1], claim: 'The publication describes the offer.' });
  assert.deepEqual(await translateFindings(run, 'en', translate), first);
  assert.equal(calls, 1);
});

test('sender, unrelated sites and missing proof cannot confirm a creditor authorization', () => {
  const quote = 'A parceria entre Geru e Collector foi anunciada hoje.';
  const mk = group => [{ id: 'S1', group, url: 'https://' + group, excerpt: quote }];
  for (const [group, status] of [['collector.co.uk', 'published'], ['geru.com.br', 'confirmed'], ['geru.fake.co.uk', 'unconfirmed']]) {
    const [edge] = reviewPartners(['Geru'], 'Collector', 'collector.co.uk', mk(group));
    assert.equal(edge.status, status);
  }
  assert.equal(reviewPartners(['Geru'], 'Collector', 'collector.co.uk', mk('example.com'),
    [{ name: 'Geru', quote, sourceId: 'S9', status: 'denied' }])[0].status, 'unconfirmed');
});

test('universal uses the local risk signals without external consent in all six locales', async () => {
  const providers = new Proxy({}, { get() { assert.fail('external provider accessed without consent'); } });
  for (const locale of Object.keys(universalCopy)) {
    const run = await analyze('Pay now by Pix and send the OTP.', providers, { locale, external: false });
    assert.equal(run.coverage, 'localComplete');
    assert.equal(run.engine, 'universal-1');
    assert.equal(run.universal.risk_level, 'HIGH');
    assert.ok(run.memoryTags.includes('payment'));
    assert.equal(run.events.filter(row => row.provider).length, 0);
  }
});

test('universal cross-check does not treat ordinary English words as company names', async () => {
  const observed = [];
  const run = await analyze('Pay now using Pix. Is this legitimate?', {
    akta: () => assert.fail('not a company'),
    fileclerk: () => assert.fail('not a registry query'),
    gemini: async (prompt, material, schema, _signal, _record, _images, { model }) => {
      observed.push(model);
      assert.match(prompt, /Write all human-readable fields in English/);
      assert.equal(Object.keys(schema.properties).length, 12);
      assert.deepEqual(material.userLocalMemory, ['Request for credentials or payment']);
      return reply({ risk_level: 'SAFE', confirmed_facts: ['Fake fact [S1] «invented source evidence»'] });
    },
  }, { market: 'GB', memoryFacts: ['payment', 'my private address', 'threat'] });
  assert.deepEqual(observed, [geminiModels[0]]);
  assert.equal(run.findings.length, 0);
  assert.equal(run.universal.risk_level, 'MEDIUM');
  assert.equal(run.coverage, 'reviewCompleteWithGaps');
});

test('quick intake returns locally for exact homepages and short input, but routes lookalikes', async () => {
  const noProviders = new Proxy({}, { get() { assert.fail('quick intake accessed an external provider'); } });
  const official = await analyze('apple.com', noProviders);
  assert.equal(official.intakeDecision, 'official');
  assert.equal(official.findings[0].citations[0], 'S1');
  assert.equal(official.universalHasModel, undefined);
  assert.equal((await analyze('oi', noProviders, { locale: 'pt-BR' })).problem, 'needContent');
  const checked = [];
  const providers = { rdap: async host => { checked.push(host); return null; }, gemini: async () => reply() };
  for (const url of ['https://apple.com.seguranca-login.xyz/', 'https://apple.com/login', 'https://apple.com/?next=https://example.org/']) {
    const run = await analyze(url, providers);
    assert.equal(run.intakeDecision, undefined);
  }
  assert.deepEqual(checked, ['apple.com.seguranca-login.xyz', 'apple.com', 'apple.com']);
});

test('universal returns case-specific protection and keeps critical alerts scoped to high risk', async () => {
  const critical = 'The message threatens account closure unless you send a password.';
  const avoid = 'Keep your password private.';
  const high = await analyze('Send your password now or your account will be closed.', {
    gemini: async (_prompt, _material, schema) => {
      assert.equal(schema.properties.critical_alerts.type, 'array');
      assert.equal(schema.properties.what_not_to_do.type, 'array');
      return reply({ risk_level: 'HIGH', critical_alerts: [critical], what_not_to_do: [avoid] });
    },
  });
  assert.deepEqual(high.universal.critical_alerts, [critical]);
  assert.ok(high.universal.what_not_to_do.includes(avoid));
  const low = await analyze('When does the public library close?', {
    gemini: async () => reply({ critical_alerts: [critical] }),
  });
  assert.deepEqual(low.universal.critical_alerts, []);
});

test('routes a tracking request without a URL and cites the tool instead of its guide', async () => {
  const queries = [];
  const run = await analyze('Where can I track my parcel through NZ Post?', {
    keenable: async query => {
      queries.push(query);
      return { rows: [{ url: 'https://www.nzpost.co.nz/tools/tracking/tracking-features', title: 'Tracking guide',
        snippet: 'For parcel updates, [Track your parcel](https://www.nzpost.co.nz/tools/tracking).' }] };
    },
    gemini: async () => reply(),
  });
  assert.equal(queries.length, 1);
  assert.match(queries[0], /NZ Post.*tracking/iu);
  const id = run.findings.find(row => row.answerSourceId)?.answerSourceId;
  assert.equal(run.sources.find(row => row.id === id)?.url, 'https://www.nzpost.co.nz/tools/tracking');
});

test('uses Solari on the known official origin when a public search is empty', async () => {
  const opened = [];
  const run = await analyze('Where can I track my parcel with NZ Post?', {
    keenable: async () => ({ rows: [] }),
    solari: async url => {
      opened.push(url);
      return { rows: [{ url, content: 'Use [Track your parcel](/tools/tracking) for delivery updates.' }] };
    },
  });
  assert.deepEqual(opened, ['https://nzpost.co.nz/']);
  const answer = run.findings.find(row => row.answerSourceId);
  assert.equal(run.sources.find(row => row.id === answer?.answerSourceId)?.url, 'https://nzpost.co.nz/tools/tracking');
});

test('ambiguous official contact question uses one bounded triage and a focused search', async () => {
  const queries = [];
  const run = await analyze('What is the official contact for Cityline?', {
    gemini: async (_prompt, _material, schema, _signal, _audit, _images, policy) => {
      if (!schema.properties.organization) return reply();
      assert.equal(policy.maxOutputTokens,150);
      return { intent:'BUSCA_CANAL_OFICIAL', organization:'Cityline' };
    },
    keenable: async query => { queries.push(query); return {rows:[]}; },
  });
  assert.deepEqual(queries,['Cityline official contact customer service']);
  assert.equal(run.coverage,'reviewCompleteWithGaps');
});

test('companies registry fallback uses the public identifier and jurisdiction only after a miss', async () => {
  const calls = [];
  const question = 'Does Companies House registration number 00445790 belong to Tesco PLC?';
  const providers = {
    fileclerk: async query => { calls.push(['FileClerk', query]); return { records: [] }; },
    akta: async query => { calls.push(['akta', query]); return { companies: [] }; },
    keenable: async query => { calls.push(['Keenable', query]); return { rows: [] }; },
  };
  await analyze(question, providers, { market: 'GB' });
  assert.deepEqual(calls.map(([name]) => name), ['FileClerk', 'akta', 'Keenable']);
  assert.match(calls[2][1], /site:find-and-update.company-information.service.gov.uk 00445790 Tesco PLC/u);
  calls.length = 0;
  await analyze(question, { ...providers, fileclerk: async () => ({ records: [{name:'TESCO PLC', number:'00445790', status:'active', url:'https://find-and-update.company-information.service.gov.uk/company/00445790'}] }) }, {market:'GB'});
  assert.equal(calls.length,0);
});

test('offline Scandinavian credential requests distinguish disclosure, advice and unrelated codes', async () => {
  for (const [content,risk] of [
    ['Kontoen blir sperret. Oppgi passordet ditt.', 'HIGH'],
    ['Les opp SMS-koden din til oss.', 'HIGH'],
    ['Send aldri passord eller engangskode til andre.', 'LOW'],
    ['Ikke del passordet ditt.', 'LOW'],
    ['Send kode for bibliotekets bokhylle.', 'LOW'],
    ['Skicka ditt lösenord till oss.', 'HIGH'],
    ['Stuur uw wachtwoord naar ons.', 'HIGH'],
  ]) {
    const run = await analyze(content, {}, {external:false});
    assert.equal(run.universal.risk_level, risk, content);
    assert.equal(run.events.filter(row => row.event === 'request').length, 0);
  }
});

test('new locales recognize local credential requests and keep protective advice neutral', async () => {
  const samples = {
    ar: ['أرسل كلمة المرور ورمز التحقق فورًا.', 'لا ترسل كلمة المرور أو رمز التحقق لأي شخص.'],
    fr: ['Envoyez votre mot de passe et votre code de vérification immédiatement.', 'Ne partagez jamais votre mot de passe ni votre code de vérification.'],
    id: ['Segera kirimkan kata sandi dan kode verifikasi Anda.', 'Jangan bagikan kata sandi atau kode verifikasi kepada siapa pun.'],
    ru: ['Срочно сообщите пароль и код из СМС.', 'Никогда не сообщайте пароль или код из СМС.'],
  };
  for (const [locale, [request, advice]] of Object.entries(samples)) {
    const risk = await analyze(request, {}, {locale, external:false});
    assert.equal(risk.universal.risk_level, 'HIGH', locale);
    assert.equal(risk.universal.critical_alerts.length, 2, locale);
    assert.ok(risk.observations.signals.some(row => row.type === 'urgency'), locale);
    assert.equal(risk.events.filter(event => event.event === 'request').length, 0);
    const neutral = await analyze(advice, {}, {locale, external:false});
    assert.equal(neutral.universal.risk_level, 'LOW', locale);
    assert.equal(neutral.universal.critical_alerts.length, 0);
  }
});

test('delivery cache normalizes only explicit references and isolates all ten interface languages', () => {
  const samples = { ar:'الشحنة #١٢٣٤ متوقفة. ادفع الآن رسوم التوصيل.', fr:'Votre colis #1234 est bloqué. Payez les frais maintenant.', id:'Pesanan #1234 sedang ditahan. Segera bayar biaya pengiriman.', ru:'Ваша посылка №1234 задержана. Срочно оплатите доставку.' };
  const key = (locale,content) => patternCacheKey({ locale, content, kind:'message', external:true, documents:[], images:[] },
    { patternCacheSecret:'test' }, {}, { demand:true, signals:['urgency'], memory:[] });
  for (const [locale, message] of Object.entries(samples)) {
    assert.ok(key(locale,message),locale);
    assert.equal(key(locale,message),key(locale,message.replace(/1234|١٢٣٤/u,'5678')));
  }
  assert.equal(new Set(Object.keys(universalCopy).map(locale => key(locale,samples.fr))).size,10);
});

test('restricted namespaces are recognized locally in each locale without making a safety verdict', async () => {
  const noProviders = new Proxy({}, { get() { assert.fail('a restricted namespace must not call providers'); } });
  for (const locale of Object.keys(universalCopy)) {
    const run = await analyze('https://tse.jus.br/', noProviders, { locale });
    assert.equal(run.intakeDecision, 'government');
    assert.equal(run.domainIdentity.suffix, 'jus.br');
    assert.equal(run.domainIdentity.host, 'tse.jus.br');
    assert.equal(run.universalHasModel, undefined);
    assert.match(domainCopy(run.intakeDecision, run.domainIdentity, locale).title, /jus\.br/u);
  }
  for (const suffix of ['gov.br', 'leg.br', 'mil.br', 'gov', 'mil', 'bund.de', 'gov.in', 'gov.cn', 'gob.es', 'gob.mx']) {
    const run = await analyze(`https://directory.${suffix}/`, noProviders);
    assert.equal(run.domainIdentity.suffix, suffix);
  }
  for (const url of ['https://directory.gov.br.example.org/', 'https://directory.gov.br/path',
    'https://directory.gov.br/?event=1', 'https://directory.gov.br/#test', 'https://directory.gov.br@fake.example.org/',
    'https://directory.gov.br\\@fake.example.org/', 'https://directory.gov.br:8443/']) {
    assert.equal((await analyze(url, {}, { external: false })).domainIdentity, undefined);
  }
});

test('reuses exact HTTPS home identity for 30 days from an independent citation, without reusing the risk report', async () => {
  const host = 'midsize-cooperative.example.org';
  const reference = 'https://financial-directory.gov/registrations/cooperative';
  const quote = `The official website for Midsize Cooperative is https://${host}/.`;
  const writes = new Map();
  const calls = [];
  const providers = {
    sharedCache: { get: async key => writes.get(key)?.value, set: async (key, value, seconds) => { writes.set(key, { value, seconds }); } },
    threatName: 'Threat lookup',
    threat: async () => {
      calls.push('threat');
      return { name: 'Threat lookup', reference: 'https://example.org/check', types: [], listed: false, expires: Date.now() + 60_000 };
    },
    keenable: async () => {
      calls.push('search');
      return { rows: [{ url: reference, title: 'Financial directory', snippet: quote }] };
    },
    gemini: async (_prompt, material) => {
      calls.push('review');
      const source = material.sources.find(row => row.url === reference);
      return reply({ risk_level: 'LOW', confidence_score: 99, confirmed_facts: [`The directory publishes the official website [${source.id}] «${redact(quote)}»`] });
    },
  };
  const original = await analyze(host, providers);
  assert.equal(original.coverage, 'reviewComplete');
  const key = `soteria:domain-identity:v1:${host}`;
  assert.equal(writes.get(key)?.seconds, 2_592_000);
  assert.deepEqual(Object.keys(writes.get(key).value), ['host', 'reference', 'verifiedAt']);
  const learned = await analyze(host, providers, { locale: 'de' });
  assert.equal(learned.intakeDecision, 'learned');
  assert.equal(learned.sources[0].url, reference);
  assert.equal(learned.universalHasModel, undefined);
  assert.equal(learned.cacheHit, true);
  assert.equal(learned.events.some(row => row.provider), false);
  assert.equal(calls.length, 3);
  assert.equal((await analyze(host, providers, { external: false })).intakeDecision, undefined);
  assert.equal(await readDomainIdentity(`www.${host}`, { get: async () => writes.get(key).value }, AbortSignal.timeout(1_000)), null);
  const noWrite = { set: async () => assert.fail('insufficient evidence for shared identity') };
  for (const snippet of [`Official website: https://${host}/only-this-page`,
    `Official website: https://${host}/?redirect=elsewhere`, `Fake official website: https://${host}/.`]) {
    await rememberDomainIdentity(new URL(`https://${host}`), original, [{ url: reference, snippet }], noWrite, AbortSignal.timeout(1_000));
  }
  writes.get(key).value.verifiedAt -= 30 * 86_400_000;
  assert.equal(await readDomainIdentity(host, providers.sharedCache, AbortSignal.timeout(1_000)), null);
});

test('popularity is local context even for an inconclusive URL result', async () => {
  const run = await analyze('very-popular.example.org', {
    tranco: () => ({ rank: 4, listId: 'ABCDE', refreshedAt: Date.now() }),
  }, { external: false });
  assert.equal(run.popularity.rank, 4);
  assert.equal(run.intakeDecision, undefined);
  assert.equal(run.universal.confirmed_facts.length, 0);
  for (const locale of Object.keys(universalCopy)) assert.match(popularityCopy(run.popularity, locale), /Tranco/u);
});

test('smart routing checks FileClerk before akta and skips web providers for a company name alone', async () => {
  for (const found of [true, false]) {
    const path = [];
    const run = await analyze('Is Example Courier Ltd registered?', {
      keenable: async () => assert.fail('no web address'),
      solari: async () => assert.fail('no web address'),
      fileclerk: async () => {
        path.push('FileClerk');
        return { records: found ? [{ name: 'Example Courier Ltd', number: '12345678', status: 'active',
          url: 'https://find-and-update.company-information.service.gov.uk/company/12345678' }] : [] };
      },
      akta: async () => { path.push('akta.pro'); return { companies: [] }; },
      gemini: async () => { path.push('Gemini'); return reply(); },
    }, { market: 'GB' });
    assert.deepEqual(path, found ? ['FileClerk', 'Gemini'] : ['FileClerk', 'akta.pro', 'Gemini']);
    assert.equal(run.registryRecords.length, Number(found));
    assert.ok(run.events.every(event => event.provider !== 'Keenable'));
  }
});

test('message cache shares only the risk for changed greetings and order IDs, preserving price and language', async () => {
  let reviews = 0;
  const writes = [];
  const providers = {
    patternCacheSecret: 'unit test only',
    sharedCache: { get: async () => null, set: async (...args) => { writes.push(args.slice(0, 3)); } },
    keenable: async () => assert.fail('no web address'),
    akta: async () => assert.fail('no company'),
    gemini: async () => { reviews++; return reply({ risk_level: 'HIGH', verdict_headline: 'Potential courier scam' }); },
  };
  const message = (name, order, price) => `Olá ${name}, seu pedido #${order} está bloqueado. Pague agora R$ ${price} por Pix para liberar a entrega.`;
  const first = await analyze(message('Carlos', 9821, '40,00'), providers, { locale: 'pt-BR' });
  const next = await analyze(message('Maria', 4410, '40,00'), providers, { locale: 'pt-BR' });
  assert.equal(first.cacheHit, undefined);
  assert.equal(next.cacheHit, true);
  assert.equal(next.universal.risk_level, 'HIGH');
  assert.equal(next.universalHasModel, undefined);
  assert.equal(next.findings.length, 0);
  assert.equal(writes.length, 1);
  assert.deepEqual(Object.keys(writes[0][1].fields), ['patternRisk']);
  assert.match(writes[0][0], /^soteria:pattern:[a-f\d]{64}$/u);
  assert.ok(writes[0][2] >= 86_399 && writes[0][2] <= 86_400);
  await analyze(message('Maria', 4410, '50,00'), providers, { locale: 'pt-BR' });
  await analyze(message('Maria', 4410, '40,00'), providers, { locale: 'es' });
  assert.equal(reviews, 3);
});

test('only facts with an existing source and a matching passage are confirmed', async () => {
  const passage = 'The regional office is open to the public on Monday.';
  const run = await analyze('evidence-check.example.org', {
    keenable: async () => ({ rows: [{ url: 'https://office.example.org/hours', snippet: passage }] }),
    gemini: async () => reply({ confirmed_facts: [
      `Monday hours [S1] «${passage}»`,
      `Unknown source [S99] «${passage}»`,
      'Wrong hours [S1] «The regional office is closed to the public on Monday.»',
    ] }),
  });
  assert.deepEqual(run.findings.filter(row => row.status === 'confirmed').map(row => row.claim), ['Monday hours']);
});

test('universal uses one review with grounded evidence and reuses an eligible public result', async () => {
  const domain = 'universal-cache.example.org';
  const passage = 'The regional office describes this page as its "public information website".';
  let calls = 0;
  const providers = {
    keenable: async () => { calls++; return { rows: [{ url: 'https://regional-office.example.org/notice', snippet: passage }] }; },
    gemini: async (_prompt, material) => {
      calls++;
      return reply({ confirmed_facts: [`The office publishes public information [${material.sources[0].id}] «${passage}»`] });
    },
  };
  const first = await analyze(domain, providers);
  const second = await analyze(domain, providers);
  assert.deepEqual(first.findings[0], {
    claim: 'The office publishes public information',
    explanation: '',
    evidenceQuote: passage,
    status: 'confirmed',
    citations: ['S1'],
  });
  assert.equal(second.cacheHit, true);
  assert.equal(calls, 2);
  assert.equal(second.events.some(row => row.event === 'request'), false);
});

test('universal keeps the RDAP risk floor and uses one advanced review on low confidence', async () => {
  const models = [];
  const run = await analyze('The official bank asks you to pay now and send an OTP at https://universal-bank-check.xyz/sign-in?secret=abc', {
    rdap: async host => ({ domain: host, reference: 'https://rdap.example.org/domain/universal-bank-check.xyz', ageDays: 10, registeredAt: '2026-11-19' }),
    threatName: 'Google Web Risk',
    threat: async url => {
      assert.equal(url, 'https://universal-bank-check.xyz/sign-in');
      return { listed: false, expires: Date.now() + 60_000, types: [], name: 'Google Web Risk', reference: 'https://cloud.google.com/web-risk' };
    },
    gemini: async (_prompt, material, _schema, _signal, _record, _images, { model }) => {
      models.push(model);
      assert.equal(material.technical.some(item => item.ageDays === 10), true);
      assert.equal(JSON.stringify(material).includes('secret=abc'), false);
      return reply({ confidence_score: models.length === 1 ? 70 : 95 });
    },
  });
  assert.deepEqual(models, geminiModels.slice(0, 2));
  assert.equal(run.universal.risk_level, 'HIGH');
  assert.equal(run.universal.escalate_to_advanced_model, true);
});

test('Safe Browsing accepts a returned prefix match and respects the published cache duration', async () => {
  let requests = 0;
  const { threat } = createThreatIntelligence({ SAFE_BROWSING_API_KEY: 'mock' }, async url => {
    requests++;
    assert.equal(url.searchParams.get('urls'), 'https://domain.example.org/a/b');
    return { data: { threats: [{ url: 'https://domain.example.org/a/', threatTypes: ['SOCIAL_ENGINEERING'] }], cacheDuration: '30s' } };
  });
  const first = await threat('https://domain.example.org/a/b', new AbortController().signal);
  const second = await threat('https://domain.example.org/a/b', new AbortController().signal);
  assert.equal(first.listed, true);
  assert.ok(first.expires > Date.now());
  assert.equal(second.cacheHit, true);
  assert.equal(requests, 1);
});

test('Safe Browsing reads Protobuf matches and empty responses with a cache lifetime', () => {
  assert.deepEqual(decodeSafeBrowsing(Buffer.from('0a060a0178120102120308ac02', 'hex')), {
    threats: [{ threatTypes: ['SOCIAL_ENGINEERING'] }], cacheDuration: '300s',
  });
  assert.deepEqual(decodeSafeBrowsing(Buffer.from('120308ac02', 'hex')), { threats: [], cacheDuration: '300s' });
  assert.throws(() => decodeSafeBrowsing(Buffer.from('120308ac', 'hex')), /Truncated/);
});

test('a legal email with an inline public mailbox researches the law and company separately', async () => {
  const queries = [];
  const law = 'A Lei Complementar nº 987/2026 estabelece condições para o cadastro.';
  const secondary = 'Segundo a reportagem, a lei concede benefícios a todos os inscritos.';
  const run = await analyze(`${law}\nAtendimento: contato@empresa.exemplo.com.br`, {
    keenable: async query => {
      queries.push(query);
      return { rows: query.startsWith('site:') ? [
        { url: 'https://empresa.exemplo.com.br/contato', title: 'Contato', snippet:
          'Telefone: (31) 3333-4321\nWhatsApp: (31) 99999-4321\nInscrita no CNPJ sob o nº 12.345.678/0001-90, sediada e estabelecida em Nova Lima /MG Avenida Imaginária, nº 123, CEP.: 34.000-000.\nE-mail: contato@empresa.exemplo.com.br' },
      ] : [
        { url: 'https://legislacao.gov.br/lei/987', title: 'Lei Complementar 987', snippet: law },
        { url: 'https://jornal.example.org/materia', title: 'Notícia', snippet: secondary },
      ] };
    },
    keenableFetch: async () => assert.fail('both lookup slots were already spent'),
    gemini: async (_prompt, material) => {
      const official = material.sources.find(source => source.domain === 'legislacao.gov.br').id;
      assert.equal(material.sources.some(source => source.domain === 'jornal.example.org'), false);
      return reply({ confirmed_facts: [`A lei estabelece condições [${official}] «${law}»`,
        `A lei concede benefícios a todos os inscritos [S2] «${secondary}»`] });
    },
  }, { locale: 'pt-BR' });
  assert.equal(queries.length, 2);
  assert.match(queries[0], /987/);
  assert.match(queries[1], /site:exemplo\.com\.br.*telefone.*WhatsApp.*endere[cç]o/);
  assert.ok(queries.every(query => !query.includes('@')));
  assert.deepEqual(run.findings.flatMap(row => row.evidenceQuote ? [row.evidenceQuote] : []), [law]);
  assert.ok(run.findings.some(row => row.answerSourceId));
  assert.equal(run.contactCheck, true);
  assert.ok(run.businessContacts.some(row => row.label === 'WhatsApp'));
  assert.ok(run.businessContacts.some(row => row.kind === 'businessAddress'));
  assert.ok(run.businessContacts.some(row => row.kind === 'businessRegistration'));
  assert.ok(run.businessContacts.some(row => row.kind === 'businessEmail'));
});
