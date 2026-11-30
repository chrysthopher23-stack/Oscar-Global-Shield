import { domainCopy, localizedFindings, reportAssessment } from '../../shared/universal-copy.js';
import { locale, t } from '../ui/language.js';
import { investigation } from './state.js';
import { element, icon, sourceLink } from '../ui/dom.js';

export const displayedIdentity = run => domainCopy(run.intakeDecision, run.domainIdentity, locale);
export function assessment(run) {
  if (run?.status !== 'completed' || !run.universal) return null;
  const identity = displayedIdentity(run);
  if (identity) return { ...run.universal, verdict_headline: identity.title, recommended_action: identity.action };
  return reportAssessment(run, locale);
}
export const riskColor = ({ risk_level }) => risk_level === 'HIGH' ? 'risk-high' : risk_level === 'MEDIUM' ? 'risk-medium' : 'risk-low';
export const assessmentTitle = (run, verdict) => displayedIdentity(run)?.title || [
  t(run.universal.risk_level), verdict?.verdict_headline !== t(run.universal.risk_level) ? verdict?.verdict_headline : '',
].filter(Boolean).join(' · ');
export function currentFindings() {
  return localizedFindings(investigation.current, locale);
}
export const coverageNotes = { localComplete: 'localNote', needsSubject: 'subjectNote', lookupEmpty: 'emptyLookupNote', lookupComplete: 'sourcesNote', reviewCompleteWithGaps: 'reviewGapsNote' };
export function citationsFor(ids, compact = false) {
  const list = element('ul', undefined, 'citation-list');
  const identity = displayedIdentity(investigation.current);
  for (const id of ids) {
    const source = investigation.current.sources.find(entry => entry.id === id);
    if (!source) continue;
    const item = element('li');
    const title = identity?.source || source.title || source.domain;
    const link = sourceLink(source, compact ? source.domain : title);
    if (compact) {
      link.title = title;
      link.prepend(icon('link'));
    }
    item.append(link);
    list.append(item);
  }
  return list;
}
