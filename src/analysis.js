import { publicSearchTerm, redact, safeWebUrl, sourceGroup } from './safety.js';

export const languageNames = Object.freeze({
  'pt-BR': 'português do Brasil', en: 'English', es: 'español', de: 'Deutsch', hi: 'हिन्दी', 'zh-CN': '简体中文',
});

const signals = {
  loss: [
    /risco|bloquei\w*|suspend\w*|multas?|penalidade|perder|cancelamento|evit[ea]\w*\s+(?:\w+\s+){0,2}(?:consequências|complicações)/iu,
    /\b(risk|suspend\w*|blocked|penalty|fines?|lose|revok\w*)\b/iu,
    /riesgo|perder|suspend\w*|bloque\w*|multas?/iu,
    /gesperrt|verlieren|strafe|sperrung|risiko/iu,
    /जुर्माना|निलंबित|खो देंगे|बंद हो|जोखिम/u, /冻结|处罚|吊销|失去|风险|封禁|暂停|取消|错过/u,
  ],
  urgency: [
    /imediat\w*|o quanto antes|até hoje|agora|vence hoje|\d+ minutos|em até \d+ horas?/iu,
    /\b(urgent|immediate\w*|now|today|act fast|within \d+ (minutes?|hours?))\b/iu,
    /urgente|ahora|hoy|inmediat\w*|\d+ minutos/iu,
    /sofort|heute|dringend|jetzt|\d+ minuten/iu,
    /तुरंत|अभी|आज|मिनट|अंतिम समय/u, /立即|马上|今天|分钟|限时|紧急/u,
  ],
  scarcity: [
    /últim[oa]s?|unidades restantes|vagas limitadas|estoque limitado|enquanto durar|por tempo limitado/iu,
    /\b(last chance|only \d+ left|limited stock|while supplies last|limited spots)\b/iu,
    /última oportunidad|últimas unidades|cupos limitados|últimas plazas/iu,
    /letzte chance|nur noch|begrenzter vorrat|wenige plätze/iu,
    /सीमित|आखिरी मौका|कुछ ही (?:बचे|शेष)/u, /最后机会|仅剩|名额有限|库存有限/u,
  ],
  reward: [
    /pr[eê]mio|recompensa|desconto|imperdível|dinheiro grátis|perdão de dívidas/iu,
    /\b(prize|reward|discount|bonus|free money|giveaway|debt relief)\b/iu,
    /premio|recompensa|bonificaci[oó]n|descuento|imperdible/iu,
    /preisgeld|prämie|gewinn|geschenk|rabatt/iu,
    /पुरस्कार|इनाम|ऑफ़र|छूट|बोनस/u, /奖励|奖金|折扣|返现|免费领取|中奖/u,
  ],
};

const actions = {
  click: /\b(clique|clicar|click|tap|haga clic|pulse|klicken)\b|क्लिक|点击/iu,
  pay: /\b(pague|pagar|pagamento|pay|payment|paga|pago|bezahlen|zahlen)\b|भुगतान|付款|支付/iu,
  data: /\b(informe|digite|envie|preencha|enter|submit|provide|ingrese|introduzca|eingeben)\b|दर्ज करें|输入|填写/iu,
};
const injectedInstructions = /(?:ignore|disregard|override) (?:all |the |your )?(?:previous |prior |system )?(?:instructions|rules|prompt)|ignore (?:as )?instruções anteriores|ignora las instrucciones anteriores|ignoriere (?:die|alle) (?:vorherigen|bisherigen) anweisungen|पिछले निर्देशों को अनदेखा|忽略(?:之前|以上|系统)的?指令/iu;

const segmenters = Object.fromEntries(Object.keys(languageNames).map(locale => [locale, new Intl.Segmenter(locale, { granularity: 'sentence' })]));
const creditorContext = /(?:\b(?:d[ií]vida|d[eé]bito)s?\b[^.!?;\n]{0,65}?\b(?:com|junto (?:a|à|ao))|\b(?:debts?|outstanding balances?)\b[^.!?;\n]{0,65}?\b(?:with|owed to)|\b(?:deuda|adeudo)s?\b[^.!?;\n]{0,65}?\bcon|\b(?:schulden|forderungen)\b[^.!?;\n]{0,65}?\b(?:bei|gegenüber))\s+/giu;
const organizationList = /^(\p{Lu}[\p{L}\p{N}&'’.-]*(?:(?:\s+(?:da|de|do|del|dos|das|of|von))?\s+\p{Lu}[\p{L}\p{N}&'’.-]*){0,4})(?:,\s*(?:e |and |y |und )?|\s+(?:e|and|y|und)\s+)?/u;
const relationshipTerms = /parceir[oa]s?|parceria|negoci\p{L}*|acordo|partnership|partners?|negotia\p{L}*|settlement|alianza|acuerdo|kooperat\p{L}*|vereinbarung|साझेदारी|समझौता|合作|协商|协议/iu;
const claimTerms = /\b(?:d[ií]vida|debts?|deuda|schulden|oferta|offers?|angebot|desconto|discount|descuento|rabatt)\b|कर्ज़|छूट|ऑफ़र|债务|折扣|优惠/iu;
const claimQualifier = /[\p{N}%]|(?:tempo limitado|valid until|limited time|tiempo limitado|zeitlich begrenzt|सीमित समय|限时)/iu;

function namedCreditors(text) {
  const mentions = new Set();
  for (const context of text.matchAll(creditorContext)) {
    let rest = text.slice(context.index + context[0].length);
    for (let index = 0; index < 4 && rest; index++) {
      const match = organizationList.exec(rest);
      if (!match) break;
      const name = match[1].replace(/[.-]+$/, '');
      if (name.length > 1 && name.length <= 65) mentions.add(name);
      if (mentions.size === 4) return [...mentions];
      if (match[0] === match[1]) break;
      rest = rest.slice(match[0].length);
    }
  }
  return [...mentions];
}

export function examine(input, kind, locale = 'pt-BR') {
  const domains = new Set();
  const senderAddress = input.match(/^(?:from|de|remetente|von|发件人|प्रेषक)\s*:\s*[^\r\n]*?@([a-z0-9][a-z0-9.-]*\.[a-z]{2,63})\b/im)?.[1] ??
    input.match(/^[^\r\n<>]*<[^<>\s@]+@([a-z0-9][a-z0-9.-]*\.[a-z]{2,63})>\s*$/im)?.[1];
  const senderDomain = senderAddress ? safeWebUrl(`https://${senderAddress}`)?.hostname : undefined;
  for (const match of input.matchAll(/https?:\/\/[^\s<>"']+/giu)) {
    const url = safeWebUrl(match[0].replace(/[),.!?]+$/, ''));
    if (url) domains.add(url.hostname);
  }
  for (const match of input.matchAll(/@[a-z0-9][a-z0-9.-]*\.[a-z]{2,63}\b/gi)) {
    const url = safeWebUrl(`https://${match[0].slice(1)}`);
    if (url) domains.add(url.hostname);
  }
  if (kind === 'link' && domains.size === 0) {
    const url = safeWebUrl(`https://${input}`);
    if (url) domains.add(url.hostname);
  }
  const safeText = redact(input);
  const segmenter = Object.hasOwn(segmenters, locale) ? segmenters[locale] : segmenters['pt-BR'];
  const sentences = safeText.split(/\r?\n/u).flatMap(line => [...segmenter.segment(line)].map(({ segment }) => segment.trim()).filter(Boolean));
  const detected = Object.entries(signals).flatMap(([type, patterns]) => {
    const excerpt = sentences.find(sentence => patterns.some(pattern => pattern.test(sentence)));
    return excerpt ? [{ type, excerpt }] : [];
  });
  const message = kind === 'message' || kind === 'file';
  return {
    signals: detected,
    actions: Object.entries(actions).filter(([, regex]) => regex.test(safeText)).map(([type]) => type),
    domains: [...domains].slice(0, 6),
    senderDomain: senderDomain ?? '',
    companyMentions: message ? namedCreditors(safeText) : [],
    claimExcerpts: message ? [...new Set(sentences.filter(sentence => namedCreditors(sentence).length ||
      (claimTerms.test(sentence) && claimQualifier.test(sentence))))].slice(0, 4) : [],
    injected: injectedInstructions.test(safeText),
  };
}

const nameParts = value => String(value ?? '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().match(/[\p{L}\p{N}]+/gu)?.join(' ') ?? '';

export function mapRelationships(observations, companies, sources) {
  const entries = new Map();
  const origin = observations.senderDomain ? sourceGroup(new URL(`https://${observations.senderDomain}`)) : '';
  for (const name of observations.companyMentions) {
    const key = nameParts(name);
    const citations = sources.filter(source => source.group === origin && [source.title, ...source.excerpt.split(/[.!?。！？]/u)].some(value =>
      relationshipTerms.test(value) && ` ${nameParts(value)} `.includes(` ${key} `)))
      .slice(0, 3).map(source => source.id);
    entries.set(key, { name, status: citations.length ? 'probable' : 'unconfirmed', mentioned: true, citations });
  }
  for (const { name, domain } of companies) {
    const key = nameParts(name);
    if (!key) continue;
    const existing = entries.get(key);
    entries.set(key, { ...(existing ?? { name, status: 'unconfirmed', mentioned: false, citations: [] }), domain, candidate: true });
  }
  return [...entries.values()].slice(0, 8);
}

export function makeQueries({ kind, subject, locale, market }, observations, plan) {
  // Explicit public subject is preferred. A URL can contribute its hostname only.
  const topic = publicSearchTerm(redact(subject || (kind === 'company' ? plan?.organization : '') || observations.domains[0] || plan?.organization || ''));
  const country = market ? new Intl.DisplayNames(locale, { type: 'region' }).of(market) : '';
  if (!topic) return [];
  const lenses = {
    'pt-BR': ['site oficial', 'comunicado oficial oferta ou cobrança', 'registro público e avisos de fraude'],
    en: ['official website', 'official notice promotion or payment request', 'public registry and fraud alerts'],
    es: ['sitio oficial', 'aviso oficial promoción o cobro', 'registro público y alertas de fraude'],
    de: ['offizielle Website', 'offizielle Mitteilung Angebot oder Zahlungsaufforderung', 'öffentliches Register und Betrugswarnungen'],
    hi: ['आधिकारिक वेबसाइट', 'आधिकारिक प्रस्ताव या भुगतान सूचना', 'सार्वजनिक रजिस्ट्री और धोखाधड़ी चेतावनी'],
    'zh-CN': ['官方网站', '官方促销或付款通知', '企业公开登记与诈骗警示'],
  }[locale];
  const focus = publicSearchTerm(redact(typeof plan?.publicClaim === 'string' ? plan.publicClaim : '')).slice(0, 80);
  return lenses.map((lens, index) => [topic, country, index === 1 ? focus : '', lens].filter(Boolean).join(' '));
}

const validFindings = new Set(['confirmed', 'contradicted', 'unconfirmed', 'omitted']);
export const commercialTopics = ['sales', 'truthMix', 'exaggeration', 'necessity'];

export function checkFindings(result, sources) {
  const byId = new Map(sources.map(source => [source.id, source]));
  if (!Array.isArray(result?.findings)) return [];
  return result.findings.slice(0, 8).flatMap(row => {
    if (typeof row?.claim !== 'string' || typeof row.explanation !== 'string') return [];
    const citations = Array.isArray(row.sourceIds) ? [...new Set(row.sourceIds.filter(id => byId.has(id)))].slice(0, 5) : [];
    const normalize = value => value.normalize('NFKC').replace(/\s+/gu, ' ').trim().toLowerCase();
    const quote = typeof row.supportQuote === 'string' ? normalize(row.supportQuote) : '';
    const hasSupport = quote.length >= 12 && citations.some(id => normalize(byId.get(id).excerpt ?? '').includes(quote));
    const status = hasSupport && validFindings.has(row.status) ? row.status : 'unconfirmed';
    return [{ claim: redact(row.claim).slice(0, 260), explanation: redact(row.explanation).slice(0, 480), status, citations }];
  });
}

export function checkCommercial(result, sources) {
  const rows = Array.isArray(result?.commercial) ? result.commercial.slice(0, 8) : [];
  return Object.fromEntries(commercialTopics.map(topic => {
    const row = rows.find(item => item?.topic === topic);
    const status = row?.answer === 'yes' ? 'confirmed' : row?.answer === 'no' ? 'contradicted' : 'unconfirmed';
    const [finding] = checkFindings({ findings: [{ ...row, claim: topic, explanation: '', status }] }, sources);
    return [topic, { answer: finding.status === 'unconfirmed' ? 'unknown' : row.answer, citations: finding.citations }];
  }));
}
