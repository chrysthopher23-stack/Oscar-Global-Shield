import { investigation } from '../state.js';
import { locale, t } from '../../ui/language.js';
import { api, providerStatus } from '../../ui/api.js';
import { localizedFindings } from '../../../shared/universal-copy.js';
import { $, element, icon, pill, sourceLink } from '../../ui/dom.js';
import { citationsFor, coverageNotes, currentFindings } from '../presentation.js';
import { commercialPanel } from '../commercial.js';

const translatingCases = new Map();
async function requestFindingTranslation(id, requested) {
  const key = id + ':' + requested;
  if (translatingCases.get(key) === 'pending' || investigation.current?.id !== id || requested !== locale) return;
  translatingCases.set(key, 'pending');
  document.dispatchEvent(new Event('soteria-translation'));
  try {
    const updated = await api('/api/cases/' + id + '/translation', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ locale: requested }) });
    if (!updated.translations?.[requested]?.length || localizedFindings(updated, requested).some(row => row.needsTranslation)) {
      throw new Error('Incomplete translation');
    }
    if (investigation.current?.id === id) investigation.current.translations = { ...investigation.current.translations, [requested]: updated.translations[requested] };
    translatingCases.delete(key);
  } catch { translatingCases.set(key, 'failed'); }
  if (investigation.current?.id === id && requested === locale) document.dispatchEvent(new Event('soteria-translation'));
}
export function renderFacts(body) {
  const findings = currentFindings();
  if (investigation.current.imageReview && investigation.current.locale === locale) {
    const imageReading = element('details');
    imageReading.append(element('summary', t('imagesRead')), element('p', investigation.current.imageReview));
    body.append(imageReading);
  }
  if (findings.some(row => row.needsTranslation)) {
    const id = investigation.current.id;
    const requested = locale;
    const key = `${id}:${requested}`;
    const attempt = translatingCases.get(key);
    const button = element('button', t(attempt === 'pending' ? 'translating' : 'translate'), 'outline cyan');
    button.disabled = attempt === 'pending';
    button.onclick = () => void requestFindingTranslation(id, requested);
    if (!attempt && investigation.current.external && investigation.current.status === 'completed' && !$('investigate-view').hidden && providerStatus?.Gemini === 'configured') {
      translatingCases.set(key, 'scheduled');
      setTimeout(() => {
        if (translatingCases.get(key) !== 'scheduled') return;
        translatingCases.delete(key);
        if (!$('investigate-view').hidden && investigation.current?.id === id && requested === locale) void requestFindingTranslation(id, requested);
      }, 350);
    }
    body.append(element('p', t(attempt === 'failed' ? 'translateFail' : 'otherLanguage'), 'muted translation-hint'), button);
  }
  const extracted = investigation.current.status === 'completed' && investigation.current.coverage !== 'reviewComplete' ? investigation.current.observations.claimExcerpts ?? [] : [];
  const entries = findings.length ? findings : extracted.map(claim => ({ claim, status: 'unconfirmed', explanation: t('claimPending'), citations: [] }));
  const list = element('ul', undefined, 'findings-list');
  for (const finding of entries) {
    const row = element('li', undefined, `fact-entry ${finding.status}`);
    const heading = element('div', undefined, 'fact-heading');
    heading.append(icon(finding.status === 'confirmed' ? 'check-circle' : 'warning'), element('h3', finding.claim),
      pill(t(finding.status === 'confirmed' ? 'factConfirmed' : finding.status), finding.status));
    const evidence = element('div', undefined, 'fact-evidence');
    const explanation = finding.explanation ||
      (finding.citations?.length && finding.status === 'confirmed' ? '' : t('insufficientQuote'));
    evidence.append(element('strong', t('factEvidence')));
    if (explanation && (finding.explanation || !finding.evidenceQuote)) evidence.append(element('p', explanation));
    if (finding.evidenceQuote && finding.evidenceQuote !== finding.explanation) evidence.append(element('p', finding.evidenceQuote));
    evidence.append(citationsFor(finding.citations));
    const destination = investigation.current.sources.find(source => source.id === finding.answerSourceId);
    if (destination) evidence.prepend(sourceLink(destination, destination.url));
    row.append(heading, evidence);
    list.append(row);
  }
  if (entries.length) body.append(list);
  else body.append(element('p', t(investigation.current.status === 'running' ? 'running' : coverageNotes[investigation.current.coverage] || 'noFindings'), 'muted'));

  if (Object.keys(investigation.current.commercial ?? {}).length) body.append(commercialPanel(investigation.current.commercial));
}
