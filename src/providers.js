import { GeminiLimiter, geminiModels, normalizedName, redact, safeWebUrl, sourceGroup } from './safety.js';
import { contactExcerpt } from './business.js';
import { lookupCompany } from './fileclerk.js';
import { readPublicSource } from './solari.js';

class ProviderError extends Error {
  constructor(status) { super('Provider request failed'); this.status = status; }
}

async function request(url, { signal, timeout = 12_000, headers, body, method = body ? 'POST' : 'GET' }) {
  const response = await fetch(url, {
    method, redirect: 'error',
    headers: { accept: 'application/json', ...headers, ...(body ? { 'content-type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.any([signal, AbortSignal.timeout(timeout)]),
  });
  if (!response.ok) throw new ProviderError(response.status);
  if (response.status === 204) return { data: null, headers: response.headers };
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
export const imageSchema = {
  type: 'object', properties: {
    review: string,
    images: { type: 'array', items: { type: 'object', properties: { visibleText: string }, required: ['visibleText'] } },
  }, required: ['review', 'images'],
};
export const planSchema = {
  type: 'object', properties: {
    organization: string, publicClaim: string, counterparties: { type: 'array', items: string, maxItems: 4 },
    primaryQuery: string, publisherDomain: string,
    checks: { type: 'array', maxItems: 8, items: {
      type: 'object', properties: { passageId: string, claim: string, query: string, publicRule: { type: 'boolean' } }, required: ['claim', 'query'],
    } },
  }, required: ['organization', 'publicClaim', 'counterparties', 'checks', 'primaryQuery', 'publisherDomain'],
};
export const reportSchema = {
  type: 'object', properties: {
    findings: { type: 'array', items: {
      type: 'object', properties: {
        checkId: string, claim: string, explanation: string,
        status: { type: 'string', enum: ['confirmed', 'contradicted', 'unconfirmed', 'omitted'] },
        sourceIds: { type: 'array', items: string }, supportQuote: string,
        siteAuthority: { type: 'string', enum: ['company', 'authority', 'none'] },
      }, required: ['checkId', 'claim', 'explanation', 'status', 'sourceIds', 'supportQuote'],
    } },
    commercial: { type: 'array', items: { type: 'object', properties: {
      topic: { type: 'string', enum: ['sales', 'truthMix', 'exaggeration', 'necessity'] },
      answer: { type: 'string', enum: ['yes', 'no', 'unknown'] }, messageQuote: string, sourceIds: { type: 'array', items: string }, supportQuote: string,
    }, required: ['topic', 'answer', 'messageQuote', 'sourceIds', 'supportQuote'] } },
    relationships: { type: 'array', maxItems: 6, items: { type: 'object', properties: {
      name: string,
      status: { type: 'string', enum: ['published', 'confirmed', 'unconfirmed'] },
      evidence: { type: 'array', maxItems: 4, items: { type: 'object', properties: {
        sourceId: string, quote: string, role: { type: 'string', enum: ['publisher', 'counterparty'] },
      }, required: ['sourceId', 'quote', 'role'] } },
    }, required: ['name', 'status', 'evidence'] } },
    contacts: { type: 'array', maxItems: 12, items: { type: 'object', properties: {
      kind: { type: 'string', enum: ['businessPhone', 'businessEmail', 'businessAddress', 'businessRegistration'] },
      value: string, label: string, sourceId: string, quote: string,
    }, required: ['kind', 'value', 'sourceId', 'quote'] } },
    affiliation: { type: 'object', properties: { name: string, sourceId: string, quote: string },
      required: ['name', 'sourceId', 'quote'] },
  }, required: ['findings', 'commercial', 'relationships'],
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
  const solariEnabled = solariKey && env.SOLARI_READ_PUBLIC_PAGES === '1';
  const keenableHeaders = keenableKey ? { 'x-api-key': keenableKey } : { 'x-keenable-title': 'Oscar Global Shield' };

  return {
    configuration: {
      Gemini: geminiKey ? 'configured' : 'unconfigured',
      Keenable: keenableKey ? 'configured' : 'free',
      'akta.pro': aktaKey ? 'configured' : 'unconfigured',
      FileClerk: 'free',
      Treg: tregKey ? 'configured' : 'unconfigured',
      Solari: solariEnabled ? 'configured' : solariKey ? 'connectionOnly' : 'unconfigured',
    },
    fileclerk: (query, signal) => lookupCompany(query, signal, request),
    gemini: geminiKey ? async (system, input, schema, signal, record, images = []) => {
      const parts = [{ text: JSON.stringify(input) }, ...images.map(({ mimeType, data }) => ({ inlineData: { mimeType, data } }))];
      for (const model of geminiModels) {
        await limiter.take(model, signal, () => record('quota', model));
        record('request', model);
        try {
          const { data } = await request(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
            signal, timeout: 28_000, headers: { 'x-goog-api-key': geminiKey }, body: {
              systemInstruction: { parts: [{ text: system }] },
              contents: [{ role: 'user', parts }],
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
          if (model === geminiModels.at(-1) || (error.status && error.status !== 429 && error.status < 500)) throw error;
        }
      }
    } : null,
    async keenable(query, signal, excludeDomains = []) {
      const { data, headers } = await request(`https://api.keenable.ai/v1/search${keenableKey ? '' : '/public'}`, {
        signal, headers: keenableHeaders,
        body: { query, max_results: 4, snippet_max_length: 900, disable_cards: true,
          ...(excludeDomains.length ? { exclude_domains: excludeDomains } : {}) },
      });
      return { rows: Array.isArray(data.results) ? data.results : [], usage: {
        results: data.results?.length ?? 0, remaining: asNumber(headers.get('x-ratelimit-remaining')),
        costUsd: keenableKey ? asNumber(data.usage?.cost_usd) : 0,
      } };
    },
    async keenableFetch(urls, signal) {
      const { data, headers } = await request(`https://api.keenable.ai/v1/fetch${keenableKey ? '' : '/public'}`, {
        signal, headers: keenableHeaders, body: { urls, content: { max_chars: 32_000 } },
      });
      const rows = Array.isArray(data.results) ? data.results : [];
      return { rows, usage: { results: rows.filter(row => typeof row?.content === 'string').length, remaining: asNumber(headers.get('x-ratelimit-remaining')),
        costUsd: keenableKey ? asNumber(data.usage?.cost?.amount ?? data.usage?.cost_usd) : 0 } };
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
    solari: solariEnabled ? (url, signal) => readPublicSource(url, signal, solariKey, request) : null,
  };
}

function asNumber(value) {
  return value !== null && value !== undefined && value !== '' && Number.isFinite(Number(value)) ? Number(value) : null;
}

export function addSources(existing, result, provider, contactGroup, limit = contactGroup ? 14 : 10, perGroup = limit > 14 ? 5 : 3) {
  for (const item of result.rows) {
    const url = safeWebUrl(item?.url);
    if (!url || existing.length >= limit || existing.some(source => source.url === url.href)) continue;
    const group = sourceGroup(url);
    if (existing.filter(source => source.group === group).length >= perGroup) continue;
    const title = typeof item.title === 'string' ? redact(item.title).slice(0, 180) : url.hostname;
    const excerpt = item.snippet ?? item.description;
    const text = typeof excerpt === 'string' ? excerpt.replace(/\*{0,2}\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)\*{0,2}/giu,
      (_, label, link) => {
        const host = safeWebUrl(link)?.hostname;
        return host && !label.toLowerCase().includes(host) ? `${label} (${host})` : label;
      }) : '';
    existing.push({
      id: `S${existing.length + 1}`, title, url: url.href, domain: url.hostname, group,
      excerpt: redact(text).slice(0, 900), provider,
      ...(group === contactGroup ? { contactExcerpt: contactExcerpt(text) } : {}),
    });
  }
}
