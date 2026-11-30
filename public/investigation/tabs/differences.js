import { investigation } from '../state.js';
import { locale, t } from '../../ui/language.js';
import { reportDifferences } from '../../../shared/universal-copy.js';
import { element, listEntry } from '../../ui/dom.js';
import { citationsFor, currentFindings } from '../presentation.js';

export function renderContradictions(body) {
  const findings = currentFindings();
  const rows = reportDifferences(investigation.current, locale, findings);
  if (!rows.length) {
    const key = investigation.current.status === 'running' ? 'contradictionsPending' :
      (investigation.current.findings.length && !findings.length || investigation.current.discrepancies?.some(row => row.kind === 'comparison') && locale !== investigation.current.locale) ? 'otherLanguage' :
      investigation.current.coverage === 'reviewComplete' ? 'noContradictions' : 'noRecordedDiff';
    body.append(element('p', t(key), 'muted'));
    return;
  }
  const list = element('ul', undefined, 'report-list');
  for (const row of rows) {
    const item = listEntry(list, row.claim, row.explanation);
    if (row.evidenceQuote) item.append(element('blockquote', row.evidenceQuote, 'message-quote'));
    item.append(citationsFor(row.citations ?? []));
  }
  body.append(list);
}
