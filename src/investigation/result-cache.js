import { createHash } from 'node:crypto';
import { version, promptRevision, validOutput } from './assessment-schema.js';

export const day = 86_400_000;
const cacheLimit = 250;
const cache = new Map();
export function cacheKey(input, target, memory, providers) {
  const bare = /^(?:https?:\/\/)?[\p{L}\d.-]+\/?$/iu.test(input.content.trim());
  if (!input.external || !target.direct || !target.link || !bare || target.link.pathname !== '/' ||
      input.subject || input.documents.length || input.images.length || memory.length) return null;
  const identity = [version, promptRevision, target.link.href, input.locale, input.market, providers.threat ? providers.threatName : 'no-feed'];
  return `soteria:${createHash('sha256').update(JSON.stringify(identity)).digest('hex')}`;
}

export async function readCache(key, providers, signal) {
  if (!key) return null;
  const recent = cache.get(key);
  if (recent?.expires > Date.now()) return recent.fields;
  cache.delete(key);
  try {
    const saved = await providers.sharedCache?.get(key, signal);
    const fields = saved?.fields;
    if (saved?.expires > Date.now() && key.startsWith('soteria:pattern:') &&
        ['MEDIUM', 'HIGH'].includes(fields?.patternRisk)) return { patternRisk: fields.patternRisk };
    if (saved?.expires > Date.now() && validOutput(fields?.universal) && Array.isArray(fields.findings) &&
        Array.isArray(fields.sources) && fields.coverage === 'reviewComplete') {
      const { universal, universalHasModel, technical, sources, findings, businessContacts, contactCheck, coverage } = fields;
      if (Array.isArray(technical) && Array.isArray(businessContacts)) {
        return { universal, universalHasModel, technical, sources, findings, businessContacts, contactCheck, coverage };
      }
    }
  } catch { signal.throwIfAborted(); }
  return null;
}

export async function writeCache(key, providers, fields, signal) {
  if (!key) return;
  const now = Date.now();
  const lookup = fields.technical?.find(row => row.kind === 'threat');
  const expires = providers.threat && !fields.patternRisk ? Math.min(now + day, lookup?.expires ?? 0) : now + day;
  if (expires - now < 1_000 || lookup?.listed) return;
  const saved = { expires, fields };
  cache.delete(key);
  cache.set(key, saved);
  if (cache.size > cacheLimit) cache.delete(cache.keys().next().value);
  try { await providers.sharedCache?.set(key, saved, Math.floor((expires - now) / 1_000), signal); }
  catch { signal.throwIfAborted(); }
}
