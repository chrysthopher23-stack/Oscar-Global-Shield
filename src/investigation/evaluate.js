import { domainToUnicode } from 'node:url';
import { addEvent } from '../investigation-events.js';
import { mapRelationships } from '../analysis.js';
import { getAffiliationDisclosure, getBusinessContacts } from '../business.js';
import { publisherFor } from './publisher.js';
import { issuerPage, servicePage } from '../official-lookup.js';
import { sourceGroup } from '../safety.js';
import { impersonation, institutionalContactPath } from './case-input.js';

export function assessEvidence(run, input, intake, research) {
  const { text, observations, target, intent, businessMail, demand, deceptiveDomains, localCritical } = intake;
  const { entityMatches, registryMatches, registryEvidence } = research;
  const technicalSignals = run.technical.filter(row => row.kind !== 'threat' || row.expires > Date.now());
  const listed = technicalSignals.find(row => row.listed);
  const age = technicalSignals.find(row => row.kind === 'rdap');
  const unicode = target.link ? domainToUnicode(target.link.hostname) : '';
  const mixedScript = unicode.split('.').some(label => /\p{Script=Latin}/u.test(label) && /[\p{Script=Cyrillic}\p{Script=Greek}]/u.test(label));
  const suspiciousSuffix = /\.(?:xyz|top|vip|icu|click)$/iu.test(unicode);
  const patterns = [observations.signals.length && 'pressure', demand && 'payment',
    (mixedScript || suspiciousSuffix || deceptiveDomains.length) && 'domain', age && age.ageDays < 60 && 'newDomain', listed && 'threat'].filter(Boolean);
  const noFootprint = demand && target.explicitIdentity && entityMatches === 0 && registryMatches === 0 &&
    run.events.some(row => row.provider === 'Keenable' && row.event === 'response') && !run.sources.some(row => row.provider === 'Keenable');
  const highRisk = localCritical.length > 0 || listed || noFootprint || (age && age.ageDays < 60 && (impersonation.test(text) || demand)) || mixedScript && demand;
  const minimum = highRisk ? 'HIGH' : demand || mixedScript || intake.warnings.attention.length ? 'MEDIUM' : 'LOW';
  const publisher = run.sources.find(row => issuerPage(intent,row)) || publisherFor(run.sources, target, run);
  run.contactCheck = Boolean(publisher || businessMail && run.events.some(event => event.call?.reason === 'businessContacts'));
  const channelSources = intent && !businessMail ? run.sources.filter(row => row === publisher && intent.service === 'site' ||
    intent.service === 'contact' && issuerPage(intent,row) && (servicePage(intent,row) || institutionalContactPath.test(new URL(row.url).pathname))) : run.sources;
  run.businessContacts = getBusinessContacts(null, channelSources, '', [], channelSources.length ? publisher : null, target.organization);
  if (registryEvidence && intent.market === 'FR') {
    const source = run.sources.find(row => row.id === registryEvidence.sourceId);
    const address = source.excerpt.match(/\b(?:Adresse postale|Adresse du siège social)\s*[.:]\s*([^;|\n]{8,170})/iu)?.[1]?.trim();
    if (address && /\b\d{5}\b/u.test(address) && !run.businessContacts.some(row => row.kind === 'businessAddress' && row.value === address))
      run.businessContacts.push({ kind: 'businessAddress', value: address, sourceId: source.id });
  }
  if (businessMail && publisher && run.companies.some(row => row.domain && sourceGroup(new URL('https://' + row.domain)) === target.contactGroup) &&
      run.businessContacts.some(row => row.kind === 'businessRegistration')) {
    const registration = run.businessContacts.find(row => row.kind === 'businessRegistration');
    run.businessIdentity = { domain: target.contactGroup, citations: [registration.sourceId] };
  }
  run.publisherDisclosure = getAffiliationDisclosure(null, run.sources, publisher);
  run.relationships = mapRelationships(observations, run.companies, run.sources, null);
  if (run.relationships.length) addEvent(run, 'relationshipsMapped');
  return { highRisk, technicalSignals, listed, age, patterns, minimum, publisher };
}
