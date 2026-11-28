import { normalizedName, publicSearchTerm, redact } from './safety.js';

const companyNumber = /^(?:[A-Z]{2}\d{6}|\d{8})$/u;

export function registryQuery(market, name, text) {
  if (market !== 'GB') return '';
  const registration = text.match(/\b(?:companies house|company|company registration)\s+(?:number|no\.?|n[º°])\s*[:#]?\s*([A-Z]{2}\d{6}|\d{8})\b/iu)?.[1];
  const number = [registration, name, text].map(value => value?.trim().toUpperCase()).find(value => value && companyNumber.test(value));
  return number || publicSearchTerm(name);
}

export async function lookupCompany(query, signal, request) {
  let number = query.toUpperCase();
  let searchName;
  let calls = 1;
  if (!companyNumber.test(number)) {
    const url = new URL('https://fileclerk.co.uk/api/v1/companies/search');
    url.searchParams.set('q', query);
    const { data } = await request(url, { signal });
    const normalized = normalizedName(query);
    const exact = Array.isArray(data.items) ? data.items.filter(row => row?.match === 'exact' && normalizedName(row.company_name) === normalized &&
      typeof row.company_number === 'string' && companyNumber.test(row.company_number)) : [];
    if (exact.length !== 1) return { records: [], usage: { companyMatches: 0, requests: calls } };
    ({ company_number: number, company_name: searchName } = exact[0]);
    calls++;
  }
  const url = `https://fileclerk.co.uk/api/v1/companies/${number}/deadlines?view=compact`;
  const { data } = await request(url, { signal });
  const company = data.company;
  if (!company || company.number !== number || typeof company.name !== 'string' || !company.name.trim() ||
      (searchName && normalizedName(searchName) !== normalizedName(company.name))) {
    return { records: [], usage: { companyMatches: 0, requests: calls } };
  }
  const name = redact(company.name).slice(0, 150);
  const status = typeof company.status === 'string' ? redact(company.status).slice(0, 60) : '';
  return { records: [{ name, number, status, url: `https://find-and-update.company-information.service.gov.uk/company/${number}` }],
    usage: { companyMatches: 1, requests: calls } };
}
