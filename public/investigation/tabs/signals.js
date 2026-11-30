import { investigation } from '../state.js';
import { locale, t } from '../../ui/language.js';
import { socialRows } from '../../../shared/universal-copy.js';
import { element, listEntry } from '../../ui/dom.js';
import { assessment } from '../presentation.js';
import { resultRow, textList } from '../summary.js';

export function renderSignals(body) {
  const report = assessment(investigation.current);
  if (report?.critical_alerts?.length || report?.what_not_to_do?.length) {
    const safety = element('div', undefined, 'report-safety');
    if (report.critical_alerts?.length) safety.append(resultRow('critical', 'warning', 'criticalAlerts', textList(report.critical_alerts)));
    if (report.what_not_to_do?.length) safety.append(resultRow('avoid', 'shield-check', 'avoidActions', textList(report.what_not_to_do)));
    body.append(safety);
  }
  const list = element('ul', undefined, 'report-list');
  for (const { label, excerpt } of socialRows(investigation.current, locale, t)) {
    const entry = listEntry(list, label);
    entry.append(element('blockquote', excerpt, 'message-quote'));
  }
  if (!report?.social_engineering_triggers) for (const signal of report?.pressure_signals ?? []) listEntry(list, signal);
  if (!list.childElementCount) list.append(element('li', t('noSignals'), 'muted'));
  body.append(list);
  if (investigation.current.observations.actions.length) {
    body.append(element('p', `${t('requestedActions')} · ${investigation.current.observations.actions.map(t).join(' · ')}`, 'muted'));
  }
}
