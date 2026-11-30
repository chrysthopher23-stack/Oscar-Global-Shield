import { investigation } from './state.js';
import { assessment, assessmentTitle, displayedIdentity, riskColor } from './presentation.js';
import { $, element, icon, sourceLink } from '../ui/dom.js';
import { caseStatus, locale, t, timeAt } from '../ui/language.js';
import { renderTelemetry } from './telemetry.js';
import { renderReport } from './facts.js';
import { renderRelationships } from './relationships.js';
import { recommendationKeys, websiteVerdict } from '../../shared/recommendations.js';
import { popularityCopy } from '../../shared/universal-copy.js';
import { milestones } from '../../shared/i18n.js';

export function renderDetail() {
  const { status, progress, events, kind: caseKind, createdAt, observations } = investigation.current;
  const identity = displayedIdentity(investigation.current);
  const sources = investigation.current.sources.map(source => identity ? { ...source, title: identity.source, provider: identity.source } : source);
  $('case-label').textContent = `${t('case')} • ${investigation.current.id.slice(0, 8).toUpperCase()}`;
  $('case-title').textContent = t(`${caseKind}Report`);
  $('case-icon').dataset.icon = { message: 'envelope-simple', link: 'link', company: 'buildings', file: 'paperclip' }[caseKind];
  const date = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(createdAt);
  const domain = observations.siteHost || observations.senderDomain || (caseKind === 'link' ? observations.domains[0] : '');
  $('case-domain').hidden = !domain;
  $('case-domain').textContent = domain || '';
  $('case-meta').textContent = date;
  $('run-status').textContent = status === 'running' && investigation.current.external ? `${t(status)} · ${progress}%` : caseStatus(investigation.current);
  $('run-status').dataset.state = status;
  $('case-progress').hidden = status !== 'running';
  $('progress').value = progress;
  $('export').hidden = status === 'running';

  renderProgress(events, status);
  renderTelemetry(investigation.current);

  const sourceList = $('sources');
  $('source-heading').textContent = sources.length ? `${t('sources')} (${sources.length.toLocaleString(locale)})` : t('sources');
  sourceList.replaceChildren();
  if (!sources.length) sourceList.append(element('li', t(status === 'running' && investigation.current.external ? 'searchStarted' : 'noSources'), 'muted'));
  for (const source of sources) {
    const entry = element('li');
    entry.append(sourceLink(source), element('span', [source.title && source.title !== source.domain ? source.domain : '', source.provider].filter(Boolean).join(' · '), 'muted'));
    if (source.excerpt) {
      const details = element('details');
      details.append(element('summary', t('searchExcerpt')), element('p', source.excerpt));
      entry.append(details);
    }
    sourceList.append(entry);
  }
  renderReport();
  renderRelationships();

  const classification = $('classification-body');
  const verdict = status === 'completed' ? (websiteVerdict(investigation.current) || (observations.signals.length ? 'pressure' : 'inconclusive')) : status;
  const symbols = { siteConfirmed: 'check-circle', contradicted: 'warning', pressure: 'warning', failed: 'warning', cancelled: 'stop' };
  const scored = status === 'completed' ? investigation.current.universal : null;
  const structured = assessment(investigation.current);
  const outcome = element('p', undefined, `case-verdict ${identity ? '' : scored ? riskColor(scored) : verdict}`);
  outcome.append(icon(identity ? 'globe' : scored?.risk_level === 'HIGH' ? 'warning' : symbols[verdict] || 'shield-check'),
    element('span', scored ? assessmentTitle(investigation.current, structured) : t(verdict)));
  classification.hidden = status === 'running';
  classification.replaceChildren(outcome);
  if (scored && investigation.current.universalHasModel) {
    classification.append(element('p', `${t('modelConfidence')} · ${scored.confidence_score}%`, 'muted'));
  }
  if (investigation.current.popularity) classification.append(element('p', popularityCopy(investigation.current.popularity, locale), 'muted'));
  const actions = scored ? [structured?.recommended_action || t('action')] : recommendationKeys(investigation.current).map(t);
  $('recommended-actions').replaceChildren(...actions.map(action => element('li', action)));
  renderBusinessContacts();
}

function renderProgress(events, status) {
  const steps = events.filter(({ event, provider }) => !provider && Object.hasOwn(milestones, event));
  const timelineEntry = ({ at, event }) => {
    const item = element('li');
    const time = element('time', timeAt(at));
    time.dateTime = at;
    item.append(time, element('span', t(milestones[event])));
    return item;
  };
  const mainResult = steps.findLast(step => step.event === 'factsReviewed') || steps.at(-1);
  const preview = steps.length > 3 && status !== 'running' ? [...steps.slice(0, 2), mainResult] : steps.slice(-3);
  $('timeline').replaceChildren(...steps.map(timelineEntry));
  $('timeline-preview').replaceChildren(...preview.map(timelineEntry));

}
function renderBusinessContacts() {
  const panel = $('company-contacts');
  panel.hidden = investigation.current.status !== 'completed';
  const body = $('contact-details');
  body.replaceChildren();
  if (panel.hidden) return;
  const contacts = [...(investigation.current.businessContacts ?? [])];
  for (const record of investigation.current.registryRecords ?? []) {
    if (!contacts.some(row => row.kind === 'businessRegistration' && row.value === record.number)) {
      contacts.push({ kind: 'businessRegistration', value: record.number, sourceId: record.sourceId });
    }
  }
  if (!contacts.length) {
    const checked = investigation.current.contactCheck ?? (investigation.current.observations.siteHost && investigation.current.coverage === 'reviewComplete');
    body.append(element('p', t(checked ? 'noBusinessContacts' : 'businessContactsNotChecked'), 'muted'));
    return;
  }
  const list = element('dl', undefined, 'contact-list');
  for (const { kind, value, sourceId, label } of contacts) {
    const details = element('dd');
    const website = ['businessWebsite', 'businessPublishedWebsite'].includes(kind);
    const homepage = website ? `https://${value}/` : '';
    details.append(website ? sourceLink({ url: homepage }, value) : element('span', value));
    const source = investigation.current.sources.find(item => item.id === sourceId);
    if (source && source.url !== homepage) details.append(sourceLink(source, source.domain));
    const row = element('div', undefined, 'contact-row');
    row.append(element('dt', label ? `${t(kind)} · ${label}` : t(kind)), details);
    list.append(row);
  }
  body.append(list);
  if (investigation.current.contactCheck) {
    const found = new Set(contacts.map(row => row.kind));
    if (investigation.current.registryRecords?.length) found.add('businessRegistration');
    const missing = ['businessPhone', 'businessEmail', 'businessAddress', 'businessRegistration'].filter(kind => !found.has(kind));
    if (missing.length) body.append(element('p', `${t('unlocatedChannels')} · ${missing.map(t).join(', ')}`, 'muted'));
  }
}
