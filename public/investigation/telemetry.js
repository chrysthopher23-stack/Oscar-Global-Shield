import { $, element, icon } from '../ui/dom.js';
import { formatUsage, milestones } from '../../shared/i18n.js';
import { caseStatus, locale, t, timeAt } from '../ui/language.js';
import { auditFields, auditRows, auditUsage } from '../../shared/audit.js';

let telemetryCase = null;
let telemetryStatus = null;
export function renderTelemetry(run) {
  const { id, status, events } = run;
  const running = status === 'running';
  const trail = $('audit-entries');
  const newCase = telemetryCase !== id;
  const expanded = newCase ? new Set() : new Set([...trail.querySelectorAll('details[open]')].map(row => row.dataset.call));
  const focused = !newCase && trail.contains(document.activeElement) ? document.activeElement.closest('.audit-entry')?.dataset.call : undefined;
  if (newCase || telemetryStatus !== status) {
    if (newCase) $('live-monitor').open = true;
    $('audit-trail').open = running;
  }
  telemetryCase = id;
  telemetryStatus = status;
  $('case-telemetry').dataset.running = String(running);
  $('audit-download').disabled = running;
  const stage = events.findLast(({ event, provider }) => !provider && Object.hasOwn(milestones, event));
  $('monitor-stage').textContent = running && stage ? t(milestones[stage.event]) : caseStatus(run);
  const rows = auditRows(events, status);
  const reason = rows.findLast(row => row.status === 'running')?.entry.call?.reason;
  $('monitor-reason').hidden = !reason;
  $('monitor-reason').textContent = reason ? t(reason) : '';
  const { attempts, partialCost, ...usage } = auditUsage(events);
  $('monitor-metrics').replaceChildren(...[
    `${t('auditCalls')} ${attempts.toLocaleString(locale)}`, ...formatUsage(usage, locale),
    partialCost || usage.costUsd === null ? t('auditPartialCost') : '',
  ].filter(Boolean).map(metric => element('li', metric)));
  $('audit-empty').hidden = rows.length > 0;
  trail.replaceChildren(...rows.map(row => {
    const { key, entry, outcome } = row;
    const disclosure = element('details', undefined, 'audit-entry');
    disclosure.dataset.call = key;
    disclosure.open = expanded.has(key);
    const summary = element('summary', undefined, 'audit-columns');
    const time = element('time', timeAt(entry.at));
    time.dateTime = entry.at;
    const outcomeUsage = formatUsage(outcome?.usage, locale);
    summary.append(icon('caret-right'), time, element('strong', entry.provider),
      element('span', t(entry.call?.reason ?? entry.event), 'audit-reason'),
      element('span', Number.isFinite(outcome?.usage?.results) && row.status === 'response' ?
        `${t('evidenceCount')} ${outcome.usage.results.toLocaleString(locale)}` : t(row.status), `audit-outcome ${row.status}`));
    const details = element('dl', undefined, 'audit-entry-details');
    const fields = auditFields(run, row);
    if (outcomeUsage.length) fields.push(['auditOutcome', outcomeUsage]);
    if (!fields.length) fields.push(['auditOutcome', [t(row.status)]]);
    for (const [label, values] of fields) details.append(element('dt', t(label)), element('dd', values.join(' · ')));
    disclosure.append(summary, details);
    return disclosure;
  }));
  if (focused !== undefined && $('audit-trail').open) {
    [...trail.children].find(row => row.dataset.call === focused)?.querySelector('summary').focus({ preventScroll: true });
  }
}
