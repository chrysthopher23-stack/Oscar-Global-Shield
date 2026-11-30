import { element } from '../ui/dom.js';
import { t } from '../ui/language.js';
import { providerStatus } from '../ui/api.js';
import { memory } from '../ui/memory.js';
import { clearPatterns } from '../pattern-memory.js';

export default {
  render({ panel, refresh }) {
    panel.append(element('p', t('helpText')), element('p', t('helpSafety')));
    if (providerStatus?.RDAP) {
      const label = element('label', undefined, 'consent');
      const toggle = element('input');
      toggle.type = 'checkbox';
      toggle.checked = memory.memoryEnabled;
      toggle.onchange = () => {
        memory.memoryEnabled = toggle.checked;
        memory.memoryCleared = false;
        localStorage.setItem('oscar-pattern-memory', memory.memoryEnabled ? 'yes' : 'no');
        refresh();
      };
      label.append(toggle, element('span', t('memory')));
      const clear = element('button', t('clearMemory'), 'outline cyan');
      clear.type = 'button';
      clear.onclick = async () => {
        memory.memoryCase = null;
        try { await clearPatterns(); memory.memoryCleared = true; } catch { memory.memoryCleared = false; }
        refresh();
      };
      panel.append(label, element('p', t('memoryInfo'), 'muted'), clear);
      if (memory.memoryCleared) panel.append(element('p', t('cleared'), 'muted'));
    }
  },
};
