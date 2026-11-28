import { GeminiLimiter, backupModel, normalizedName, primaryModel, redact, safeWebUrl, sourceGroup } from './safety.js';

class ProviderError extends Error {
  constructor(status) { super('Provider request failed'); this.status = status; }
}

async function request(url, { signal, timeout = 12_000, headers, body }) {
  const response = await fetch(url, {
    method: body ? 'POST' : 'GET', redirect: 'error',
    headers: { accept: 'application/json', ...headers, ...(body ? { 'content-type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.any([signal, AbortSignal.timeout(timeout)]),
  });
  if (!response.ok) throw new ProviderError(response.status);
  const reader = response.body.getReader();
  const chunks = [];
  let bytes = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    bytes += value.length;
    if (bytes > 1_048_576) { await reader.cancel(); throw new ProviderError(502); }
    chunks.push(value);
  }
  return { data: JSON.parse(Buffer.concat(chunks).toString('utf8')), headers: response.headers };
}

const string = { type: 'string' };
export const planSchema = {
  type: 'object', properties: { organization: string, publicClaim: string }, required: ['organization', 'publicClaim'],
};
export const reportSchema = {
  type: 'object', properties: {
    findings: { type: 'array', items: {
      type: 'object', properties: {
        claim: string, explanation: string,
        status: { type: 'string', enum: ['confirmed', 'contradicted', 'unconfirmed', 'omitted'] },
        sourceIds: { type: 'array', items: string }, supportQuote: string,
      }, required: ['claim', 'explanation', 'status', 'sourceIds', 'supportQuote'],
    } },
    commercial: { type: 'array', items: { type: 'object', properties: {
      topic: { type: 'string', enum: ['sales', 'truthMix', 'exaggeration', 'necessity'] },
      answer: { type: 'string', enum: ['yes', 'no', 'unknown'] }, messageQuote: string, sourceIds: { type: 'array', items: string }, supportQuote: string,
    }, required: ['topic', 'answer', 'messageQuote', 'sourceIds', 'supportQuote'] } },
  }, required: ['findings', 'commercial'],
};
export const translationSchema = {
  type: 'object', properties: { findings: { type: 'array', items: {
    type: 'object', properties: { claim: string, explanation: string }, required: ['claim', 'explanation'],
  } } }, required: ['findings'],
};

export function createProviders(env = process.env) {
  const limiter = new GeminiLimiter();
  const geminiKey = env.GEMINI_API_KEY?.trim();
  const keenableKey = env.KEENABLE_API_KEY?.trim();
  const aktaKey = env.AKTA_API_KEY?.trim();
  const tregKey = env.TREG_API_TOKEN?.trim();
  const solariKey = env.SOLARI_API_KEY?.trim();

  return {
    configuration: {
      Gemini: geminiKey ? 'configured' : 'unconfigured',
      Keenable: keenableKey ? 'configured' : 'free',
      'akta.pro': aktaKey ? 'configured' : 'unconfigured',
      Treg: tregKey ? 'configured' : 'unconfigured',
      Solari: solariKey ? 'connectionOnly' : 'unconfigured',
    },
    gemini: geminiKey ? async (system, input, schema, signal, record) => {
      for (const model of [primaryModel, backupModel]) {
        await limiter.take(model, signal, () => record('quota', model));
        record('request', model);
        try {
          const { data } = await request(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
            signal, timeout: 28_000, headers: { 'x-goog-api-key': geminiKey }, body: {
              systemInstruction: { parts: [{ text: system }] },
              contents: [{ role: 'user', parts: [{ text: JSON.stringify(input) }] }],
              generationConfig: {
                responseMimeType: 'application/json', responseJsonSchema: schema, maxOutputTokens: 4096,
                thinkingConfig: { thinkingLevel: 'LOW' },
              },
            },
          });
          const usage = data.usageMetadata ?? {};
          record('response', model, {
            inputTokens: usage.promptTokenCount ?? null, outputTokens: usage.candidatesTokenCount ?? null,
            thinkingTokens: usage.thoughtsTokenCount ?? null,
          });
          const content = data.candidates?.[0]?.content?.parts?.filter(part => !part.thought).map(part => part.text ?? '').join('');
          if (!content) throw new ProviderError(422);
          return JSON.parse(content);
        } catch (error) {
          signal.throwIfAborted();
          record('failed', model, { status: error.status ?? null });
          if (model === backupModel || (error.status && error.status !== 429 && error.status < 500)) throw error;
        }
      }
    } : null,
    async keenable(query, signal, excludeDomains = []) {
      const { data, headers } = await request(`https://api.keenable.ai/v1/search${keenableKey ? '' : '/public'}`, {
        signal, headers: keenableKey ? { 'x-api-key': keenableKey } : { 'x-keenable-title': 'Oscar Global Shield' },
        body: { query, max_results: 4, snippet_max_length: 900, disable_cards: true,
          ...(excludeDomains.length ? { exclude_domains: excludeDomains } : {}) },
      });
      return { rows: Array.isArray(data.results) ? data.results : [], usage: {
        results: data.results?.length ?? 0, remaining: asNumber(headers.get('x-ratelimit-remaining')),
        costUsd: keenableKey ? asNumber(data.usage?.cost_usd) : 0,
      } };
    },
    akta: aktaKey ? async (query, signal) => {
      const url = new URL('https://api.akta.pro/api/v1/company/search/');
      url.searchParams.set('query', query);
      const { data } = await request(url, { signal, headers: { 'x-api-key': aktaKey } });
      const records = Array.isArray(data.data) ? data.data : [];
      const queryUrl = safeWebUrl(`https://${query}`);
      const requestedName = normalizedName(query);
      const requestedDomain = queryUrl ? sourceGroup(queryUrl) : '';
      const matches = records.flatMap(row => {
        if (typeof row?.name !== 'string') return [];
        const website = typeof row.website === 'string' ? row.website.trim() : '';
        const companyUrl = safeWebUrl(/^https?:\/\//i.test(website) ? website : `https://${website}`);
        const matchesIdentity = requestedDomain ? companyUrl && sourceGroup(companyUrl) === requestedDomain :
          requestedName && ` ${normalizedName(row.name)} `.includes(` ${requestedName} `);
        return matchesIdentity ? [{ name: redact(row.name).slice(0, 140), domain: companyUrl?.hostname ?? '' }] : [];
      });
      return { companies: matches.slice(0, 5), usage: { companyMatches: matches.length, credits: asNumber(data.credits_consumed) } };
    } : null,
    treg: tregKey ? async (query, signal) => {
      const { data, headers } = await request('https://treg.to/call/treg.web.search', {
        signal, headers: {
          'x-treg-token': tregKey, 'x-treg-route-max-cost': '0', 'x-treg-route-waterfall': '0',
        }, body: { query, limit: 4 },
      });
      const candidates = data.output?.results ?? data.output?.items ?? data.output;
      const rows = Array.isArray(candidates) ? candidates.map(row => ({
        title: row?.title, url: row?.url ?? row?.link, snippet: row?.snippet ?? row?.description,
      })) : [];
      const micros = asNumber(headers.get('x-treg-cost-micro'));
      return { rows, usage: { results: rows.length, costUsd: micros === null ? null : micros / 1_000_000 } };
    } : null,
    solari: solariKey ? async signal => {
      // Authenticated read-only capability check. No sessions are allocated on the Starter plan.
      await request('https://api.getsolari.com/sessions', { signal, headers: { authorization: `Bearer ${solariKey}` } });
      return { usage: {} };
    } : null,
  };
}

function asNumber(value) {
  return value !== null && value !== undefined && value !== '' && Number.isFinite(Number(value)) ? Number(value) : null;
}

export function addSources(existing, result, provider) {
  for (const item of result.rows) {
    const url = safeWebUrl(item?.url);
    if (!url || existing.length >= 10 || existing.some(source => source.url === url.href)) continue;
    const group = sourceGroup(url);
    if (existing.filter(source => source.group === group).length >= 3) continue;
    const title = typeof item.title === 'string' ? redact(item.title).slice(0, 180) : url.hostname;
    const excerpt = item.snippet ?? item.description;
    existing.push({
      id: `S${existing.length + 1}`, title, url: url.href, domain: url.hostname, group,
      excerpt: typeof excerpt === 'string' ? redact(excerpt).slice(0, 900) : '', provider,
    });
  }
}
