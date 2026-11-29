import { contactExcerpt } from './business.js';
import { normalizedName, publicSearchTerm, redact, safeWebUrl, sourceGroup } from './safety.js';

const materialClaim = /\b(?:lei|law|regulation|ley|gesetz|sancion\p{L}*|firmad\p{L}*|remiss[aã]o|perd[aã]o|perdo\p{L}*|benef[ií]ci\p{L}*|benefit\p{L}*|contribui\p{L}*|venciment\p{L}*|deadline\p{L}*|debts?|d[ií]vidas?|penalt\p{L}*|juros|multas?|parcelament\p{L}*|instal\p{L}*|disco\p{L}*|descont\p{L}*|descuent\p{L}*|rabatt\p{L}*|condi\p{L}*|requisit\p{L}*)\b|免除|贷款|政府|截止|折扣|ऋण|सरकार|भुगतान|समयसीमा/iu;
const officialDomain = domain => /\.(?:gov|gouv|go)(?:\.|$)/iu.test(domain);
const numberedLaw = /\b(?:lei(?: complementar)?|ley(?: org[aá]nica)?|loi|law|act|regulation|verordnung|decreto|portaria)\s+(?:(?:n(?:[º°o.]|[úu]m(?:ero)?\.?)?|no\.)\s*)?\d{1,6}(?:[./-]\d{2,4})?\b/iu;
const governmentContext = /\b(?:govern[oa]|governament\p{L}*|government\p{L}*|gubernament\p{L}*|gobierno|regierungs\p{L}*|regierung|behörde|receita federal|gov\.br)\b|政府|政府机构|सरकार/iu;
const channelKinds = ['businessPhone', 'businessEmail', 'businessAddress', 'businessRegistration'];

// Localized query terms use public organization names and domains, never the message body.
const gapTerms = {
  'pt-BR': ['domínio autorizado portal institucional operador', 'SAC televendas ouvidoria telefone e-mail atendimento', 'CNPJ razão social endereço sede termos de uso', 'vínculo governamental parceria governo site privado', 'parceria convênio credor comunicado'],
  en: ['authorized domain corporate group operator', 'customer service sales phone email hotline', 'company registration registered address legal terms', 'government affiliation private service partnership', 'partnership agreement creditor announcement'],
  es: ['dominio autorizado grupo operador', 'atención al cliente ventas teléfono correo', 'registro empresarial razón social domicilio legal', 'vínculo gubernamental servicio privado convenio', 'colaboración convenio acreedor comunicado'],
  de: ['autorisierte Domain Unternehmensgruppe Betreiber', 'Kundendienst Verkauf Telefon E-Mail', 'Handelsregister Firma Anschrift Impressum', 'staatliche Zugehörigkeit privater Anbieter Kooperation', 'Partnerschaft Vertrag Gläubiger Mitteilung'],
  hi: ['अधिकृत डोमेन कंपनी समूह संचालक', 'ग्राहक सेवा बिक्री फ़ोन ईमेल', 'कंपनी पंजीकरण कानूनी नाम पंजीकृत पता', 'सरकारी संबद्धता निजी सेवा साझेदारी', 'साझेदारी समझौता ऋणदाता सूचना'],
  'zh-CN': ['授权域名 集团 运营主体', '客服 销售 电话 邮箱', '统一社会信用代码 企业名称 注册地址 法律声明', '政府关系 私营服务 政府合作', '合作 协议 债权人 公告'],
};

export function publicLawReference(text) {
  return text.match(numberedLaw)?.[0] ?? '';
}

export function verificationPassages(text, locale) {
  const segmenter = new Intl.Segmenter(locale, { granularity: 'sentence' });
  const passages = text.split(/\r?\n/u).flatMap(line => [...segmenter.segment(line)].map(({ segment }) => segment.replace(/^[\s*|>#-]+|[\s*|]+$/gu, '')))
    .filter(line => line.length >= 12 && /\p{L}/u.test(line) && !/^\s*(?:!\[|\[image\]|[|:#-]+$)/iu.test(line)).slice(0, 72);
  return passages.map((text, index) => ({ id: `P${index + 1}`, text: text.slice(0, 500) }));
}

export function verificationChecks(plan, passages, supplement) {
  const seen = new Set();
  const usedPassages = new Set();
  const candidates = Array.isArray(plan?.checks) ? plan.checks : [];
  const planned = candidates.slice(0, 8).flatMap(row => {
    if (typeof row?.claim !== 'string') return [];
    const anchor = passages.find(passage => passage.id === row.passageId)?.text;
    const claim = redact(row.claim.trim() || anchor || '').slice(0, 260);
    if (!claim) return [];
    const key = normalizedName(claim);
    if (seen.has(key)) return [];
    seen.add(key);
    if (anchor) usedPassages.add(row.passageId);
    const sensitive = /\[(?:id|email|key)\]/iu.test(`${claim} ${anchor ?? ''}`);
    return [{ claim, query: sensitive ? '' : reviewQuery(row.query), publicRule: row.publicRule === true || Boolean(publicLawReference(claim)) }];
  });
  const backup = supplement ? passages.filter(({ id, text }) => !usedPassages.has(id) && materialClaim.test(text) && !seen.has(normalizedName(text)) &&
    !/^(?:assunto|subject|de|from|remetente|re|para|to)\s*:/iu.test(text) && !/\[(?:email|key)\]/iu.test(text)
  ).map(({ text }) => ({ claim: text.slice(0, 260), query: '', publicRule: Boolean(publicLawReference(text)) })) : [];
  return [...planned, ...backup].slice(0, 8).map((row, index) => ({ id: `C${index + 1}`, ...row }));
}

export function reviewQuery(value) {
  if (typeof value !== 'string') return '';
  const query = redact(value);
  return /\[(?:ID|email|key|URL)\]/iu.test(query) ? '' : publicSearchTerm(query);
}

export function coverChecks(checks, findings) {
  if (!checks.length) return findings;
  const ids = new Set(checks.map(check => check.id));
  const byId = new Map();
  for (const row of findings) if (ids.has(row.checkId) && byId.get(row.checkId)?.status !== 'confirmed') byId.set(row.checkId, row);
  const rows = checks.map(({ id, claim }) => ({ ...(byId.get(id) ?? { checkId: id, status: 'unconfirmed', explanation: '', citations: [] }), claim }));
  const covered = new Set(rows.map(row => normalizedName(row.claim)));
  return [...rows, ...findings.filter(row => row.status !== 'unconfirmed' && !ids.has(row.checkId) && !covered.has(normalizedName(row.claim)))].slice(0, 8);
}

export function getPublisherSource(sources, publisherHost, name) {
  if (!publisherHost || !name) return null;
  const group = sourceGroup(new URL(`https://${publisherHost}`));
  const key = normalizedName(name);
  if (!key) return null;
  return sources.find(source => {
    if (source.group !== group) return false;
    const publication = normalizedName(`${source.title} ${source.excerpt} ${source.pageText ?? ''}`);
    return /\p{Script=Han}/u.test(key) ? publication.includes(key) : ` ${publication} `.includes(` ${key} `);
  }) ?? null;
}

export function pagesForReview(sources, contactGroup, focus, priority = new Set()) {
  const available = sources.filter(source => !source.pageAttempted && source.url.startsWith('https://'));
  const contacts = contactGroup ? available.filter(source => source.group === contactGroup &&
    (/^\/?$/.test(new URL(source.url).pathname) || /contact|contato|atendimento|help|support|impressum|privacy|privacidade|about|termos/iu.test(source.url)))
    .sort((left, right) => Number(new URL(right.url).pathname === '/') - Number(new URL(left.url).pathname === '/')) : [];
  const publicEvidence = available.filter(source => source.group !== contactGroup);
  const terms = evidenceTerms(focus);
  const official = publicEvidence.filter(source => officialDomain(source.domain))
    .sort((left, right) => relevance(right.title, terms) - relevance(left.title, terms));
  const limit = priority.size ? 4 : 3;
  const preferred = available.filter(source => priority.has(source.url));
  return [...new Set([...contacts.slice(0, priority.size ? 2 : 1), ...preferred, ...official, ...publicEvidence])].slice(0, limit);
}

export function applyPages(sources, pages, contactGroup) {
  for (const source of sources) {
    const page = pages.find(row => safeWebUrl(row?.requested_url ?? row?.url)?.href === source.url);
    const final = safeWebUrl(page?.url);
    if (typeof page?.content !== 'string' || !final || final.protocol !== 'https:' || sourceGroup(final) !== source.group) continue;
    source.pageText = redact(page.content.slice(0, 32_000));
    if (source.group === contactGroup) {
      source.contactExcerpt = [source.contactExcerpt, contactExcerpt(page.content)].filter(Boolean).join('\n').slice(0, 7_000);
    }
  }
}

const evidenceTerms = text => [...new Set(normalizedName(text).split(' ').filter(word => word.length >= 4 || /^\d{2,}$/.test(word)))];
const relevance = (text, terms) => {
  const words = new Set(normalizedName(text).split(' '));
  return terms.reduce((score, term) => score + (words.has(term) ? (/^\d+$/u.test(term) ? 3 : 1) : 0), 0);
};

export function evidenceMaterial(sources, focus, preferred = new Set()) {
  const terms = evidenceTerms(focus);
  const priority = source => Number(officialDomain(source.domain)) * 5 + Number(Boolean(source.pageText)) * 3 +
    Number(preferred.has(source.url)) * 8 + relevance(source.title, terms);
  return sources.toSorted((left, right) => priority(right) - priority(left)).slice(0, 18).map(({ id, domain, url, title, excerpt, pageText }) => ({ id, domain, url, title,
    excerpt: [excerpt, pageText?.slice(0, 1_500), ...((pageText ?? '').length > 1_500 ? pageText.split(/\n+/u)
      .map(text => ({ text, score: relevance(text, terms) })).filter(row => row.score > 0 && row.text.length > 40)
      .sort((left, right) => right.score - left.score).slice(0, 4).map(row => row.text.slice(0, 480)) : []),
      pageText?.length > 1_500 ? pageText.slice(-650) : ''].filter(Boolean).join('\n') }));
}

export function reviewGaps(run, { checks, siteHost, publisher, contactGroup, organization, lead, counterparties, text, legalReference, focus, question }) {
  const byId = new Map(run.findings.map(row => [row.checkId, row]));
  const pending = checks.filter(check => !byId.has(check.id) || byId.get(check.id).status === 'unconfirmed');
  const sitePending = Boolean(siteHost && !run.findings.some(row => ['confirmed', 'contradicted'].includes(row.status)));
  const companyPending = Boolean(!siteHost && organization && !publisher && !run.registryRecords.length);
  const contacts = new Set(run.businessContacts.map(row => row.kind));
  if (run.registryRecords.length) contacts.add('businessRegistration');
  const channels = contactGroup ? channelKinds.filter(kind => !contacts.has(kind)) : [];
  const government = Boolean(organization && !siteHost && !run.publisherDisclosure && (legalReference || governmentContext.test(text)));
  const names = new Set(counterparties.map(normalizedName));
  const relationships = run.relationships.filter(row => names.has(normalizedName(row.name)) && row.status !== 'confirmed');
  const [ownership, service, registration, affiliation, relation] = gapTerms[run.locale];
  const queries = pending.filter(check => check.query).slice(0, 2).map(check => ({ query: check.query }));
  const publicClaim = reviewQuery(focus);
  const factsPending = !run.findings.some(row => row.status !== 'unconfirmed');
  const commercialPending = run.commercial.sales?.answer === 'yes' && ['truthMix', 'exaggeration', 'necessity']
    .some(topic => run.commercial[topic]?.answer === 'unknown');
  if (!siteHost && publicClaim && !queries.length && ((question && factsPending) || commercialPending)) {
    queries.push({ query: [lead, publicClaim, ownership].filter(Boolean).join(' ') });
  }
  if (sitePending) queries.push({ query: `"${siteHost}" ${publicSearchTerm(organization)} ${ownership}`.replace(/\s+/gu, ' '), exclude: [contactGroup] });
  if (companyPending) queries.push({ query: `"${organization}" ${contactGroup ? `site:${contactGroup} ` : ''}${registration}`, group: contactGroup });
  if (channels.some(kind => ['businessPhone', 'businessEmail'].includes(kind))) {
    queries.push({ query: `site:${contactGroup} ${service}`, group: contactGroup });
  }
  if (channels.some(kind => ['businessAddress', 'businessRegistration'].includes(kind))) {
    queries.push({ query: `site:${contactGroup} ${registration}`, group: contactGroup });
  }
  if (government) queries.push({ query: `"${organization}" ${affiliation}` });
  for (const entry of relationships) {
    const exclude = run.sources.filter(source => entry.citations.includes(source.id)).map(source => source.group);
    queries.push({ query: `"${lead}" "${entry.name}" ${relation}`, exclude });
  }
  return { pending, sitePending, companyPending, channels, government, relationships, queries };
}
