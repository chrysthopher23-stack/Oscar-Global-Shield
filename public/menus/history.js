import { api } from '../ui/api.js';
import { element, listEntry } from '../ui/dom.js';
import { caseStatus, t, timeAt } from '../ui/language.js';

export default {
  load: () => api('/api/cases'),
  render({ panel, data, navigate }) {
    const list = element('ul', undefined, 'report-list');
    if (!data.length) list.append(element('li', t('noCases'), 'muted'));
    for (const record of data) {
      const entry = listEntry(list, `${t(record.kind)} · ${caseStatus(record)}`, timeAt(record.createdAt));
      const button = element('button', t('openCase'), 'outline cyan');
      button.type = 'button';
      button.onclick = () => void navigate('investigate', { id: record.id });
      entry.append(button);
    }
    panel.append(list);
  },
};
