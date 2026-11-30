import { element, icon, pill } from '../ui/dom.js';
import { t } from '../ui/language.js';
import { citationsFor } from './presentation.js';

export function commercialPanel(results) {
  const panel = element('section', undefined, 'commercial');
  panel.setAttribute('aria-labelledby', 'commercial-title');
  const title = element('h3');
  title.id = 'commercial-title';
  title.append(icon('scales'), document.createTextNode(t('commercial')));
  const grid = element('ul', undefined, 'commercial-grid');
  const topics = { sales: 'megaphone', truthMix: 'file-text', exaggeration: 'warning', necessity: 'target' };
  for (const [topic, symbol] of Object.entries(topics)) {
    const row = results[topic];
    if (!row) continue;
    const item = element('li');
    const head = element('div', undefined, 'commercial-item-head');
    const positive = topic === 'sales' && row.answer === 'yes';
    const needsAttention = ['commercialIndication', 'verifyClaims', 'yes'].includes(row.answer);
    item.dataset.tone = positive ? 'positive' : needsAttention ? 'attention' : 'neutral';
    const assessment = element('div');
    // A yes/no verdict on mixed claims needs the full question to retain its meaning.
    const label = topic === 'truthMix' && ['yes', 'no'].includes(row.answer) ? topic : 'commercialTitle_' + topic;
    assessment.append(element('h4', t(label)), pill(t(positive ? 'commercialDetected' :
      row.answer === 'notDetected' && topic !== 'truthMix' ? 'commercialAbsent' : row.answer)));
    head.append(icon(symbol), assessment);
    item.append(head);
    if (row.excerpt) item.append(element('blockquote', row.excerpt));
    if (row.reason && row.answer !== 'notDetected' && !(positive && row.excerpt && row.reason === 'commercialOffer')) {
      item.append(element('p', t(row.reason), 'muted'));
    }
    if (row.citations?.length) item.append(citationsFor(row.citations));
    grid.append(item);
  }
  panel.append(title, grid);
  return panel;
}
