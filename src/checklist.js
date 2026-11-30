import { contactExcerpt } from './business.js';
import { normalizedName, redact, safeWebUrl, sourceGroup } from './safety.js';

const officialDomain = domain => /\.(?:gov|gouv|go)(?:\.|$)/iu.test(domain);
const numberedLaw = /\b(?:lei(?: complementar)?|ley(?: org[aá]nica)?|loi|law|act|regulation|verordnung|decreto|portaria)\s+(?:(?:n(?:[º°o.]|[úu]m(?:ero)?\.?)?|no\.)\s*)?\d{1,6}(?:[./-]\d{2,4})?\b/iu;
export function publicLawReference(text) {
  return text.match(numberedLaw)?.[0] ?? '';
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

export function applyPages(sources, pages, contactGroup) {
  const pageKey = value => safeWebUrl(value)?.href.replace(/^https:\/\/www\./iu, 'https://').replace(/\/$/u, '');
  for (const source of sources) {
    const page = pages.find(row => pageKey(row?.requested_url ?? row?.url) === pageKey(source.url));
    const final = safeWebUrl(page?.url);
    if (typeof page?.content !== 'string' || !final || final.protocol !== 'https:' || sourceGroup(final) !== source.group) continue;
    source.pageText = redact(page.content.slice(0, 32_000));
    // Preserve public service links from the publisher before redaction removes paths.
    const links = new Map((source.publicLinks ?? []).map(link => [link.url, link]));
    for (const [, label, href] of page.content.slice(0,32_000).matchAll(/\[([^\]\n]{3,100})\]\((https:\/\/[^\s)]+|\/(?!\/)[^\s)]*)\)/gu)) {
      if (!URL.canParse(href, final)) continue;
      const address = new URL(href, final);
      const safe = safeWebUrl(address.href);
      if (safe && sourceGroup(safe) === source.group && !address.search && !address.hash && !/\d{6,}/u.test(safe.pathname))
        links.set(safe.href, { url: safe.href, label: redact(label) });
      if (links.size >= 80) break;
    }
    if (links.size) source.publicLinks = [...links.values()];
    if (source.group === contactGroup) {
      source.contactExcerpt = [source.contactExcerpt, contactExcerpt(page.content)].filter(Boolean).join('\n').slice(0, 7_000);
    }
  }
}

const evidenceTerms = text => [...new Set(normalizedName(text).split(' ').filter(word => word.length >= 4 || /^\d{2,}$/.test(word)))];
const relevance = (text, terms) => {
  const words = new Set(normalizedName(text).split(' '));
  return terms.reduce((score, term) => score + (words.has(term) ? (/^\d+$/u.test(term) ? 3 : 2) :
    term.length >= 6 && [...words].some(word => word.length >= 6 && word.startsWith(term.slice(0, 5))) ? 1 : 0), 0);
};

export function evidenceMaterial(sources, focus, preferred = new Set()) {
  const topics = focus.map(evidenceTerms);
  const terms = [...new Set(topics.flat())];
  const priority = source => Number(officialDomain(source.domain)) * 5 + Number(Boolean(source.pageText)) * 3 +
    Number(preferred.has(source.url)) * 8 + relevance(source.title, terms);
  const limit = 4000;
  let spent = 0;
  const segmenter = new Intl.Segmenter(undefined, { granularity: 'sentence' });
  const ranked = sources.toSorted((left, right) => priority(right) - priority(left)).slice(0, 10).map(source => {
    const passages = [...new Set([source.excerpt, source.pageText].filter(Boolean).flatMap(text =>
      text.split(/\n+/u).flatMap(line => [...segmenter.segment(line)].map(({ segment }) => segment.trim()))))]
      .filter(text => text.length >= 12).map(text => text.slice(0, 460));
    const preferredPassages = topics.flatMap(topic => {
      const best = passages.map(text => ({ text, score: relevance(text, topic) })).sort((a, b) => b.score - a.score)[0];
      return best?.score ? [best.text] : [];
    });
    const { id, domain, url, title } = source;
    return { source: { id, domain, url, title, excerpt: '' }, passages: [...new Set([...preferredPassages, ...passages])] };
  });
  const addPassage = ({ source }, text) => {
    if (!text || spent + text.length + 1 > limit) return;
    source.excerpt += (source.excerpt ? '\n' : '') + text;
    spent += text.length + 1;
  };
  for (let index = 0; index < 8; index++) {
    for (const entry of ranked) addPassage(entry, entry.passages[index]);
  }
  return ranked.map(entry => entry.source);
}
