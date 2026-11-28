import { contactExcerpt } from './business.js';
import { normalizedName, publicSearchTerm, redact, safeWebUrl, sourceGroup } from './safety.js';

const materialClaim = /\b(?:lei|law|regulation|ley|gesetz|sancion\p{L}*|firmad\p{L}*|remiss[aã]o|perd[aã]o|perdo\p{L}*|benef[ií]ci\p{L}*|benefit\p{L}*|contribui\p{L}*|venciment\p{L}*|deadline\p{L}*|debts?|d[ií]vidas?|penalt\p{L}*|juros|multas?|parcelament\p{L}*|instal\p{L}*|disco\p{L}*|descont\p{L}*|descuent\p{L}*|rabatt\p{L}*|condi\p{L}*|requisit\p{L}*)\b|免除|贷款|政府|截止|折扣|ऋण|सरकार|भुगतान|समयसीमा/iu;
const officialDomain = domain => /\.(?:gov|gouv|go)(?:\.|$)/iu.test(domain);
const numberedLaw = /\b(?:lei(?: complementar)?|ley(?: org[aá]nica)?|loi|law|act|regulation|verordnung|decreto|portaria)\s+(?:(?:n(?:[º°o.]|[úu]m(?:ero)?\.?)?|no\.)\s*)?\d{1,6}(?:[./-]\d{2,4})?\b/iu;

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
    return [{ claim, query: sensitive ? '' : reviewQuery(row.query) }];
  });
  const backup = supplement ? passages.filter(({ id, text }) => !usedPassages.has(id) && materialClaim.test(text) && !seen.has(normalizedName(text)) &&
    !/^(?:assunto|subject|de|from|remetente|re|para|to)\s*:/iu.test(text) && !/\[(?:email|key)\]/iu.test(text)
  ).map(({ text }) => ({ claim: text.slice(0, 260), query: '' })) : [];
  return [...planned, ...backup].slice(0, 8).map((row, index) => ({ id: `C${index + 1}`, ...row }));
}

export function reviewQuery(value) {
  return typeof value === 'string' ? publicSearchTerm(redact(value)) : '';
}

export function coverChecks(checks, findings) {
  if (!checks.length) return findings;
  const ids = new Set(checks.map(check => check.id));
  const byId = new Map();
  for (const row of findings) if (ids.has(row.checkId) && byId.get(row.checkId)?.status !== 'confirmed') byId.set(row.checkId, row);
  const rows = checks.map(({ id, claim }) => byId.get(id) ?? { checkId: id, claim, status: 'unconfirmed', explanation: '', citations: [] });
  const covered = new Set(rows.map(row => normalizedName(row.claim)));
  return [...rows, ...findings.filter(row => row.status !== 'unconfirmed' && !ids.has(row.checkId) && !covered.has(normalizedName(row.claim)))].slice(0, 8);
}

export function getPublisherSource(sources, publisherHost, name) {
  if (!publisherHost || !name) return null;
  const group = sourceGroup(new URL(`https://${publisherHost}`));
  const key = normalizedName(name);
  return sources.find(source => source.group === group && ` ${normalizedName(`${source.title} ${source.excerpt}`)} `.includes(` ${key} `)) ?? null;
}

export function pagesForReview(sources, contactGroup, focus) {
  const available = sources.filter(source => !source.pageAttempted && source.url.startsWith('https://'));
  const contacts = contactGroup ? available.filter(source => source.group === contactGroup &&
    (/^\/?$/.test(new URL(source.url).pathname) || /contact|contato|atendimento|help|support|impressum|privacy|privacidade|about|termos/iu.test(source.url)))
    .sort((left, right) => Number(new URL(right.url).pathname === '/') - Number(new URL(left.url).pathname === '/')) : [];
  const publicEvidence = available.filter(source => source.group !== contactGroup);
  const terms = evidenceTerms(focus);
  const official = publicEvidence.filter(source => officialDomain(source.domain))
    .sort((left, right) => relevance(right.title, terms) - relevance(left.title, terms));
  return [...new Set([...contacts.slice(0, 1), ...official, ...publicEvidence])].slice(0, 3);
}

export function applyPages(sources, pages, contactGroup) {
  for (const [index, source] of sources.entries()) {
    const page = pages[index];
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

export function evidenceMaterial(sources, focus) {
  const terms = evidenceTerms(focus);
  const priority = source => Number(officialDomain(source.domain)) * 5 + Number(Boolean(source.pageText)) * 3 + relevance(source.title, terms);
  return sources.toSorted((left, right) => priority(right) - priority(left)).map(({ id, domain, url, title, excerpt, pageText }) => ({ id, domain, url, title,
    excerpt: [excerpt, pageText?.slice(0, 2_200), ...((pageText ?? '').length > 2_200 ? pageText.split(/\n+/u)
      .map(text => ({ text, score: relevance(text, terms) })).filter(row => row.score > 0 && row.text.length > 40)
      .sort((left, right) => right.score - left.score).slice(0, 8).map(row => row.text.slice(0, 650)) : []),
      pageText?.length > 2_200 ? pageText.slice(-1_500) : ''].filter(Boolean).join('\n') }));
}

export function reportChecklist(run, publisherHost) {
  const facts = run.findings.length;
  const supported = run.findings.filter(row => row.status !== 'unconfirmed').length;
  const contacts = run.businessContacts.length;
  const contactKinds = new Set(run.businessContacts.map(row => row.kind));
  const completeContacts = ['businessPhone', 'businessEmail', 'businessAddress', 'businessRegistration'].every(kind => contactKinds.has(kind));
  const identified = Boolean(run.registryRecords?.length || run.publisherDisclosure || run.relationships.some(row => row.status !== 'unconfirmed') ||
    run.observations.siteHost && supported);
  const identify = Boolean(run.registryRecords?.length || publisherHost || run.observations.siteHost || run.relationships.length);
  return [
    { label: 'analyzeStage', state: 'stageDone' },
    { label: 'signals', state: 'stageDone' },
    { label: 'searchStage', state: run.sources.length ? 'stageDone' : run.external ? 'stagePartial' : 'stageSkipped' },
    { label: 'factsStage', state: facts ? supported === facts ? 'stageDone' : 'stagePartial' : 'stageSkipped', ...(facts && { count: `${supported}/${facts}` }) },
    { label: 'mapStage', state: identify && run.external ? identified ? 'stageDone' : 'stagePartial' : 'stageSkipped' },
    { label: 'businessContacts', state: run.contactCheck ? completeContacts ? 'stageDone' : 'stagePartial' : 'stageSkipped', ...(contacts && { count: String(contacts) }) },
    { label: 'reportStage', state: 'stageDone' },
  ];
}
