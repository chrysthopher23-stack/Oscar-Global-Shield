import { asNumber, request } from './transport.js';

export function createKeenable(keenableKey) {
  const keenableHeaders = keenableKey ? { 'x-api-key': keenableKey } : { 'x-keenable-title': 'Oscar Global Shield' };
  return {
    async keenable(query, signal, excludeDomains = []) {
      const { data, headers } = await request(`https://api.keenable.ai/v1/search${keenableKey ? '' : '/public'}`, {
        signal, headers: keenableHeaders,
        body: { query, max_results: 10, snippet_max_length: 3200, disable_cards: true,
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
  };
}
