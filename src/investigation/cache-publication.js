import { sitesFor } from '../corporate-mail.js';
import { rememberDomainIdentity } from '../domain-identity.js';
import { day, writeCache } from './result-cache.js';

export async function cacheResults(run, input, providers, signal, { intake, research, assessment, review, result, cacheKeys }) {
  const { observations, target, homepage } = intake;
  const { searchRows, creditorNames, campaignKey, publicResearchHit } = research;
  const { patterns, publisher } = assessment;
  const { output, usageFailures, escalated } = review;
  const { findings, confidence, risk } = result;
  const { messageKey, key } = cacheKeys;
  if (input.external && homepage && !observations.injected && !usageFailures.size) {
    await rememberDomainIdentity(homepage, run, searchRows, providers.sharedCache, signal);
  }
  if (messageKey && output && confidence >= 85 && !escalated && !usageFailures.size && !run.sources.length &&
      ['MEDIUM', 'HIGH'].includes(risk)) {
    await writeCache(messageKey, providers, { patternRisk: risk }, signal);
  } else if (key && !messageKey && run.coverage === 'reviewComplete' && !patterns.length && !usageFailures.size) {
    const { universal, universalHasModel, technical, sources, businessContacts, contactCheck, coverage } = run;
    await writeCache(key, providers, { universal, universalHasModel, technical, sources: sources.map(({ contactExcerpt, pageText, publicLinks, ...row }) => row),
      findings, businessContacts, contactCheck, coverage }, signal);
  }
  if (campaignKey && !publicResearchHit && confidence >= 80 && publisher && !run.events.some(row => row.event === 'failed')) {
    const groups = new Set([target.contactGroup, ...creditorNames.flatMap(name => sitesFor(name, run.sources))]);
    const rows = run.sources.filter(row => groups.has(row.group) && row.url.startsWith('https://') &&
      (row.provider === 'Keenable' || row.provider === 'akta.pro' && row.pageText)).map(row => {
      const channels = run.businessContacts.filter(contact => contact.sourceId === row.id && !contact.kind.includes('Website'))
        .map(contact => [contact.label || ({ businessPhone: 'Tel', businessAddress: 'Address:', businessRegistration: 'Registration:' }[contact.kind] || ''), contact.value].join(' ')).join('\n');
      const quotes = run.relationships.filter(edge => edge.citations.includes(row.id)).map(edge => edge.evidenceQuote).filter(Boolean);
      return { url: row.url, title: row.title, excerpt: [row.excerpt, ...quotes].join('\n').slice(0, 4000), channels };
    });
    try { if (rows.length) await providers.sharedCache.set(campaignKey, { expires: Date.now() + day, rows }, day / 1000, signal); }
    catch { signal.throwIfAborted(); }
  }
}
