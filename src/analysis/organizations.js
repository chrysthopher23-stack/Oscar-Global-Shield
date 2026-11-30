import { normalizedName } from '../safety.js';
import { sourceSupports } from './evidence.js';

const creditorContext = /(?:\b(?:d[ií]vida|d[eé]bito|pend[eê]ncia)s?\b[^.!?;\n]{0,65}?\b(?:com|junto (?:a|à|ao))|\b(?:debts?|outstanding balances?)\b[^.!?;\n]{0,65}?\b(?:with|owed to)|\b(?:deuda|adeudo)s?\b[^.!?;\n]{0,65}?\bcon|\b(?:schulden|forderungen)\b[^.!?;\n]{0,65}?\b(?:bei|gegenüber))\s+/giu;
const organizationList = /^(\p{Lu}[\p{L}\p{N}&'’.-]*(?:(?:\s+(?:da|de|do|del|dos|das|of|von))?\s+\p{Lu}[\p{L}\p{N}&'’.-]*){0,4})(?:,\s*(?:e |and |y |und )?|\s+(?:e|and|y|und)\s+)?/u;

export function namedCreditors(text) {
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

export function mapRelationships(observations, companies, sources, result) {
  const entries = new Map();
  const reviews = Array.isArray(result?.relationships) ? result.relationships.slice(0, 6) : [];
  for (const name of observations.companyMentions) {
    const key = normalizedName(name);
    const review = reviews.find(row => typeof row?.name === 'string' && normalizedName(row.name) === key);
    const evidence = Array.isArray(review?.evidence) ? review.evidence.slice(0, 4) : [];
    const sourcesFor = role => sources.filter(source => evidence.some(row =>
      row?.role === role && row.sourceId === source.id && sourceSupports(source, row.quote)));
    const publisher = sourcesFor('publisher');
    const counterparty = sourcesFor('counterparty');
    const confirmed = review?.status === 'confirmed' && publisher.some(left => counterparty.some(right => left.group !== right.group));
    const published = ['published', 'confirmed'].includes(review?.status) && (publisher.length > 0 || counterparty.length > 0);
    const citations = confirmed || published ? [...new Set([...publisher, ...counterparty].map(source => source.id))] : [];
    entries.set(key, { name, status: confirmed ? 'confirmed' : published ? 'published' : 'unconfirmed', mentioned: true,
      citations });
  }
  for (const { name, domain } of companies) {
    const key = normalizedName(name);
    if (!key) continue;
    const existing = entries.get(key);
    entries.set(key, { ...(existing ?? { name, status: 'unconfirmed', mentioned: false, citations: [] }), domain, candidate: true });
  }
  return [...entries.values()].slice(0, 8);
}

export function publicCounterparties(plan, text) {
  const names = new Map();
  if (!Array.isArray(plan?.counterparties)) return [];
  const body = ` ${normalizedName(text)} `;
  for (const candidate of plan.counterparties.slice(0, 4)) {
    if (typeof candidate !== 'string' || candidate.length > 65 || !/^[\p{L}\p{M}\p{N} &'’.-]+$/u.test(candidate)) continue;
    const name = candidate.trim();
    const key = normalizedName(name);
    if (key.length < 2 || ['email', 'id', 'key', 'url'].includes(key) || !/\p{L}/u.test(key) || !mentionsName(body, key)) continue;
    names.set(key, name);
  }
  return [...names.values()].slice(0, 2);
}

const mentionsName = (normalizedText, key) => /\p{Script=Han}/u.test(key) ? normalizedText.includes(key) : normalizedText.includes(` ${key} `);
