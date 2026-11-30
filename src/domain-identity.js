import { safeWebUrl } from './safety.js';
import { governmentNamespace } from './soteria-routing.js';

const lifetimeSeconds = 30 * 24 * 60 * 60;
const keyFor = hostname => `soteria:domain-identity:v1:${hostname}`;
const officialDesignation = /\b(?:official (?:web ?site|domain)|site oficial|sitio (?:web )?oficial|p[aá]gina oficial|dom[ií]nio oficial|offiziell\w* (?:Website|Webseite|Internetauftritt|Domain))\b|官方网站|官方域名|आधिकारिक (?:वेबसाइट|डोमेन)/u.source;
const warning = /\b(?:not|no|never|fake|fraud|scam|phishing|n[aã]o|fals[oa]|fraude|golpe|kein\w*|nicht|betrug)\b|钓鱼|诈骗|不是|假冒|नहीं|धोखाधड़ी/iu;

function independentSource(reference, host) {
  const url = typeof reference === 'string' && safeWebUrl(reference);
  const authority = url && governmentNamespace(url.hostname);
  if (!authority || url.protocol !== 'https:' || url.hostname === host ||
      url.hostname.endsWith(`.${host}`) || host.endsWith(`.${url.hostname}`)) return null;
  return url.href;
}

export async function readDomainIdentity(host, cache, signal) {
  if (!cache) return null;
  try {
    const { host: savedHost, reference, verifiedAt } = await cache.get(keyFor(host), signal) ?? {};
    const safeReference = independentSource(reference, host);
    const age = Date.now() - verifiedAt;
    if (savedHost === host && safeReference && Number.isSafeInteger(verifiedAt) && age >= 0 && age < lifetimeSeconds * 1_000) {
      return { kind: 'learned', host, reference: safeReference, verifiedAt };
    }
  } catch { signal.throwIfAborted(); }
  return null;
}

export async function rememberDomainIdentity(homepage, run, searchRows, cache, signal) {
  if (!cache || homepage?.protocol !== 'https:' || !run.universalHasModel || run.coverage !== 'reviewComplete' ||
      !['SAFE', 'LOW'].includes(run.universal.risk_level) || run.universal.confidence_score < 99 ||
      run.universal.escalate_to_advanced_model || run.universal.pressure_signals.length ||
      run.universal.attention_points.length || run.memoryTags.length) return;
  const host = homepage.hostname;
  const verifiedAt = Date.now();
  if (!run.technical.some(row => row.kind === 'threat' && row.domain === host && row.listed === false && row.expires > verifiedAt)) return;
  const address = String.raw`(?<![\p{L}\p{N}.@/_-])(?:https://)?${host.replaceAll('.', '\\.')}\/?(?=$|\s|[,;.!?)»](?:\s|$))`;
  const assignment = String.raw`\s*(?:(?:for|of|d[aoe]|von)\s+[^.:!?;\r\n]{1,80}\s+)?(?:[:：]|\b(?:is|at|es|ist)\b|é|是|为|है)\s*`;
  const predicate = String.raw`\s+(?:(?:is|es|ist|é)\s+)(?:(?:the|el|la|o|a|die|der|das)\s+)?`;
  const explicitIdentity = new RegExp(`(?:${officialDesignation})${assignment}${address}|${address}${predicate}(?:${officialDesignation})`, 'iu');
  for (const { status, evidenceQuote, citations } of run.findings) {
    if (status !== 'confirmed' || !evidenceQuote || !explicitIdentity.test(evidenceQuote) || warning.test(evidenceQuote)) continue;
    for (const id of citations) {
      const reference = independentSource(run.sources.find(source => source.id === id)?.url, host);
      if (!reference) continue;
      // Redaction removes paths from addresses. Require the raw public result to name the homepage too.
      const citesHomepage = searchRows.some(row => {
        const excerpt = row?.snippet ?? row?.description;
        return typeof excerpt === 'string' && safeWebUrl(row.url)?.href === reference &&
          explicitIdentity.test(excerpt) && !warning.test(excerpt);
      });
      if (!citesHomepage) continue;
      try { await cache.set(keyFor(host), { host, reference, verifiedAt }, lifetimeSeconds, signal); }
      catch { signal.throwIfAborted(); }
      return;
    }
  }
}
