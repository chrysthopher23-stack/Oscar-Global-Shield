import { $, element, icon, pill, sourceLink } from '../ui/dom.js';
import { investigation } from './state.js';
import { locale, t, timeAt } from '../ui/language.js';
import { milestones } from '../../shared/i18n.js';
import { assessment, citationsFor, coverageNotes, currentFindings, displayedIdentity, riskColor } from './presentation.js';
import { websiteVerdict } from '../../shared/recommendations.js';
import { popularityCopy, reportDifferences, socialRows } from '../../shared/universal-copy.js';

const homeTimeline = $('home-timeline');
const timelineStages = [
  ['started', 'localStarted'],
  ['imagesReading', 'imagesRead', 'signals', 'domainsObserved', 'injection'],
  ['searchStarted', 'sources', 'sourcesLocated'],
  ['crosscheck', 'factsReviewed', 'followup', 'relationshipsReviewed'],
  ['reportReady'],
];
export function renderHomeTimeline() {
  const events = investigation.current?.events ?? [];
  const stages = timelineStages.map(keys => events.findLast(({ event, provider }) => !provider && keys.includes(event)));
  const latest = stages.findLastIndex(Boolean);
  const local = investigation.current?.external === false;
  const running = investigation.current?.status === 'running';
  const interrupted = ['failed', 'cancelled'].includes(investigation.current?.status);
  let position = -1;
  let reached = 0;
  for (const [index, step] of [...homeTimeline.children].entries()) {
    const event = stages[index];
    step.hidden = local && (index === 2 || index === 3);
    if (!step.hidden) {
      position++;
      if (event) reached = position;
    }
    const active = running && latest === index;
    step.dataset.state = !event ? 'pending' : active ? 'active' : interrupted && latest === index ? 'interrupted' : 'complete';
    if (active) step.setAttribute('aria-current', 'step');
    else step.removeAttribute('aria-current');
    step.title = event ? t(milestones[event.event]) : '';
    const time = step.querySelector('time');
    time.hidden = !event;
    time.dateTime = event?.at ?? '';
    time.textContent = event ? timeAt(event.at) : '';
  }
  const section = homeTimeline.parentElement;
  section.style.setProperty('--stage-count', String(position + 1));
  section.style.setProperty('--stage-progress', String(reached / Math.max(1, position)));
  const lastEvent = events.findLast(({ event, provider }) => !provider && Object.hasOwn(milestones, event));
  const announcement = lastEvent ? t(milestones[lastEvent.event]) : '';
  const status = $('home-timeline-current');
  if (status.textContent !== announcement) status.textContent = announcement;
}

export function renderResult() {
  const result = $('result-content');
  const overview = $('result-overview');
  result.replaceChildren();
  overview.replaceChildren();
  overview.hidden = !investigation.current;
  $('report-button').hidden = investigation.current === null;
  if (!investigation.current) {
    result.append(element('h3', t('emptyTitle'), 'empty-title'), element('p', t('emptyText'), 'muted'));
    return;
  }
  const { status, observations } = investigation.current;
  const scored = status === 'completed' ? investigation.current.universal : null;
  const verdict = assessment(investigation.current);
  const banner = status === 'completed' ? (websiteVerdict(investigation.current) ||
    (observations.signals.length ? 'pressure' : investigation.current.coverage === 'reviewComplete' ? 'completed' : investigation.current.coverage)) : status;
  const identity = displayedIdentity(investigation.current);
  const compactRisk = scored && !identity;
  const badge = element('h3', undefined, compactRisk ? `risk-chip ${riskColor(scored)}` : `result-banner ${identity ? '' : banner}`);
  if (!compactRisk && !identity && banner === 'siteConfirmed') badge.append(icon('check-circle'));
  badge.append(element('span', compactRisk ? t(scored.risk_level) : identity?.title || t(banner)));
  const overviewHeading = element('div', undefined, 'result-overview-heading');
  overviewHeading.append(badge);
  overview.append(overviewHeading);
  if (investigation.current.problem) overview.append(element('p', t(investigation.current.problem), 'muted'));
  if (scored && investigation.current.universalHasModel) {
    const confidence = element('div', undefined, 'model-confidence');
    const meter = element('meter');
    meter.max = 100;
    meter.value = scored.confidence_score;
    const label = `${t('modelConfidence')} · ${scored.confidence_score}%`;
    meter.setAttribute('aria-label', t('modelConfidence'));
    confidence.append(element('span', label), meter);
    overviewHeading.append(confidence);
  }
  if (investigation.current.cacheHit) overview.append(element('p', t('cache'), 'muted'));
  const triggerRows = socialRows(investigation.current, locale, t);
  if (triggerRows.length) {
    const list = element('div', undefined, 'pills');
    for (const { label } of triggerRows) list.append(pill(label, 'warn'));
    overview.append(list);
  }
  if (status !== 'completed') return;

  const findings = currentFindings();
  const confirmed = findings.filter(row => row.status === 'confirmed');
  const concern = findings.find(row => row.status === 'contradicted') ?? findings.find(row => row.status === 'omitted') ??
    findings.find(row => row.status === 'unconfirmed');
  const checkNote = investigation.current.findings.length && !findings.length ? 'otherLanguage' : findings.length ? 'resultNoneConfirmed' :
    investigation.current.imageReview && investigation.current.coverage === 'needsSubject' ? 'noSources' :
    coverageNotes[investigation.current.coverage] ?? 'noFindings';
  const attention = observations.injected ? t('injection') : concern ? `${t(concern.status)} · ${concern.claim}` :
    observations.siteHost ? t('siteScope') : observations.actions.length ? `${t('requestedActions')} · ${observations.actions.map(t).join(' · ')}` :
    observations.signals.length ? t('pressure') : t('noSignals');

  const summary = element('div', undefined, 'result-summary');
  let confirmation;
  if (confirmed.length) {
    const list = element('ul', undefined, 'result-confirmations');
    for (const { claim, citations, answerSourceId, explanation } of confirmed) {
      const item = element('li');
      item.append(element('p', claim));
      if (identity && explanation) item.append(element('p', explanation, 'muted'));
      const destination = investigation.current.sources.find(source => source.id === answerSourceId);
      if (destination) item.append(sourceLink(destination, destination.url));
      if (citations?.length) item.append(citationsFor(citations, true));
      list.append(item);
    }
    confirmation = resultRow('verified', 'shield-check', 'resultConfirmed', list);
  } else {
    confirmation = resultRow('verified', 'shield-check', 'resultConfirmed', t(checkNote));
  }
  const headline = compactRisk && verdict?.verdict_headline;
  const notes = [...new Set([...(verdict?.attention_points ?? []), ...reportDifferences(investigation.current, locale, findings).map(row => row.claim)])];
  if (headline && headline !== t(scored.risk_level) && !notes.includes(headline)) notes.unshift(headline);
  const attentionRow = resultRow('attention', 'warning', 'resultAttention',
    notes.length ? textList(notes) : identity ? identity.action : attention);
  summary.append(confirmation, attentionRow);
  const critical = verdict?.critical_alerts ?? [];
  const restrictions = verdict?.what_not_to_do ?? [];
  summary.append(resultRow(critical.length ? 'critical' : 'critical quiet', 'warning', 'criticalAlerts',
    critical.length ? textList(critical) : t(scored?.critical_alerts?.length ? 'otherLanguage' : 'noCriticalAlerts')));
  const protection = element('div', undefined, 'result-protection');
  protection.append(restrictions.length ? textList(restrictions) :
    element('p', t(scored?.what_not_to_do?.length ? 'otherLanguage' : 'noAvoidActions')));
  const next = verdict?.recommended_action || (scored ? t('action') : t('guidance'));
  if (next !== identity?.action && !restrictions.includes(next)) {
    const step = element('p', undefined, 'result-next');
    step.append(element('strong', t('resultNext')), document.createTextNode(next));
    protection.append(step);
  }
  summary.append(resultRow(restrictions.length ? 'avoid' : 'avoid quiet', 'shield-check', 'avoidActions', protection));
  if (investigation.current.imageReview && investigation.current.locale === locale) summary.append(resultRow('evidence', 'file-text', 'imagesRead', investigation.current.imageReview));
  if (investigation.current.popularity) summary.append(element('p', popularityCopy(investigation.current.popularity, locale), 'muted'));
  result.append(summary);
}

export function textList(values) {
  const list = element('ul', undefined, 'result-confirmations');
  for (const text of values) list.append(element('li', text));
  return list;
}

export function resultRow(tone, symbol, label, content) {
  const row = element('section', undefined, `result-row ${tone}`);
  const body = element('div');
  body.append(element('h3', t(label)), typeof content === 'string' ? element('p', content) : content);
  row.append(icon(symbol), body);
  return row;
}
