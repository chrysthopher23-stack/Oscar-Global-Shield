import { investigation } from './state.js';
import { t } from '../ui/language.js';
import { $, element } from '../ui/dom.js';

import { renderFacts } from './tabs/findings.js';
import { renderSignals } from './tabs/signals.js';
import { renderIdentity } from './tabs/identity.js';
import { renderContradictions } from './tabs/differences.js';

const tabs = { findings: renderFacts, signals: renderSignals, relationships: renderIdentity, contradictions: renderContradictions };
export function renderReport() {
  const titleButtons = $('report-tabs');
  const body = $('report-body');
  if (!titleButtons.childElementCount) {
    for (const key of Object.keys(tabs)) {
      const button = element('button');
      button.type = 'button';
      button.dataset.reportTab = key;
      button.onclick = () => { investigation.tab = key; renderReport(); };
      titleButtons.append(button);
    }
  }
  for (const button of titleButtons.children) {
    button.textContent = t(button.dataset.reportTab);
    button.setAttribute('aria-pressed', String(button.dataset.reportTab === investigation.tab));
  }
  $('relations-section').hidden = investigation.tab !== 'relationships';
  body.replaceChildren();
  tabs[investigation.tab](body);
}
