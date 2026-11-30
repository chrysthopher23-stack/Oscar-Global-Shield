import { normalizedName, redact, safeWebUrl, sourceGroup } from '../safety.js';
import { asNumber, request } from './transport.js';

export function createAkta(aktaKey) {
  if (!aktaKey) return null;
  return async (query, signal) => {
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
  };
}
