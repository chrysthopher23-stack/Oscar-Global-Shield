import { addEvent } from '../investigation-events.js';
import { patternCacheKey, quickIntake } from '../soteria-routing.js';
import { readDomainIdentity } from '../domain-identity.js';
import { domainCopy } from '../../shared/universal-copy.js';
import { quickVerdict } from './assessment-schema.js';
import { complex } from './case-input.js';
import { cacheKey, readCache } from './result-cache.js';

export async function resolveKnownCase(run, input, providers, signal, intake) {
  const { labels, memory, text, observations, target, intent, homepage, law, demand, localCritical } = intake;
  if (intake.warnings.attention.length) return { messageKey: null, key: null };
  const quick = !localCritical.length && !observations.injected && quickIntake(input, demand || observations.signals.length > 0);
  if (quick?.kind === 'short') {
    run.problem = 'needContent';
    run.coverage = 'needsSubject';
    return null;
  }
  const prior = !localCritical.length && !quick && input.external && !observations.injected && !demand && !observations.signals.length &&
    homepage?.protocol === 'https:' && await readDomainIdentity(homepage.hostname, providers.sharedCache, signal);
  const identity = quick || prior;
  if (identity) {
    run.kind = 'link';
    run.intakeDecision = identity.kind;
    run.domainIdentity = { host: identity.host, suffix: identity.suffix, verifiedAt: identity.verifiedAt };
    if (prior) run.cacheHit = true;
    const copy = domainCopy(identity.kind, run.domainIdentity, input.locale);
    const sourceHost = new URL(identity.reference).hostname;
    run.sources.push({ id: 'S1', title: copy.source, url: identity.reference, domain: sourceHost,
      group: sourceHost, provider: copy.source, excerpt: identity.host });
    const claim = copy.title;
    run.findings.push({ claim, status: 'confirmed', citations: ['S1'] });
    run.universal = quickVerdict('LOW', claim, copy.action);
    run.universal.confirmed_facts.push(claim);
    run.contactCheck = false;
    run.coverage = 'reviewComplete';
    addEvent(run, 'factsReviewed');
    return null;
  }
  const messageKey = !intent && !localCritical.length && !observations.injected && !complex.test(text) ?
    patternCacheKey(input, providers, target, { demand, signals: observations.signals, memory, law }) : null;
  const key = !localCritical.length && input.external && !observations.injected ? messageKey || cacheKey(input, target, memory, providers) : null;
  const cached = await readCache(key, providers, signal);
  if (cached) {
    if (messageKey) {
      run.cacheHit = true;
      run.coverage = 'reviewCompleteWithGaps';
      run.universal = quickVerdict(cached.patternRisk, intake.paymentNotice ? labels.verifyCharge : labels[cached.patternRisk], labels.action, [labels.pressure], [labels.payment]);
      run.memoryTags = ['pressure', 'payment'];
      return null;
    }
    Object.assign(run, cached, { cacheHit: true });
    addEvent(run, 'sourcesLocated');
    addEvent(run, 'factsReviewed');
    return null;
  }
  return { messageKey, key };
}
