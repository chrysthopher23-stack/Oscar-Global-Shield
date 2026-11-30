import { api } from '../ui/api.js';
import { element, listEntry } from '../ui/dom.js';
import { t } from '../ui/language.js';

export default {
  load: () => api('/api/status'),
  render({ panel, data }) {
    panel.append(element('p', t('integrationInfo'), 'muted'));
    const list = element('ul', undefined, 'report-list');
    for (const [name, status] of Object.entries(data)) listEntry(list, name, t(status));
    panel.append(list);
  },
};
