import { dictionaries } from '../../shared/i18n.js';
import { universalCopy } from '../../shared/universal-copy.js';

const selectedLocale = localStorage.getItem('oscar-locale');
export let locale = Object.hasOwn(dictionaries, selectedLocale) ? selectedLocale : 'pt-BR';
export const t = key => dictionaries[locale][key] || universalCopy[locale][key] || dictionaries[locale].server;
export const timeAt = at => new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(new Date(at));
export function changeLanguage(next) {
  if (!Object.hasOwn(dictionaries, next)) return;
  locale = next;
  localStorage.setItem('oscar-locale', locale);
}

export const caseStatus = run => t(run.status === 'completed' ? (run.coverage || 'completed') : run.status);
