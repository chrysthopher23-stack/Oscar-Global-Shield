import { dictionaries } from '../shared/i18n.js';
import { makeReport } from './reports/model.js';
import { asMarkdown } from './reports/markdown.js';
import { asPdf } from './reports/pdf.js';
import { asWord } from './reports/word.js';

export const reportTypes = Object.freeze({
  md: 'text/markdown; charset=utf-8',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  pdf: 'application/pdf',
});

export function exportReport(run, format, requestedLocale) {
  const locale = Object.hasOwn(dictionaries, requestedLocale) ? requestedLocale : run.locale;
  const report = makeReport(run, locale);
  if (format === 'pdf') return asPdf(report, locale);
  if (format === 'docx') return asWord(report, locale);
  return asMarkdown(report);
}
