import { investigation } from './state.js';
import { $, element, icon, pill, sourceLink } from '../ui/dom.js';
import { t } from '../ui/language.js';
import { citationsFor } from './presentation.js';

const narrowRelations = window.matchMedia('(max-width: 760px)');
let mapSelection = { caseId: null, name: null };
narrowRelations.addEventListener('change', () => { if (investigation.current) renderRelationships(); });

function relationshipPanel(relation) {
  const panel = element('section', undefined, 'relation-evidence');
  panel.append(element('h4', `${t('relationEvidence')} · ${relation.name}`));
  const sources = (relation.citations || []).map(id => investigation.current.sources.find(source => source.id === id))
    .filter(source => source && /^https?:\/\//i.test(source.url));
  let status = t(relation.status === 'confirmed' ? 'confirmedRelation' : relation.status);
  if (relation.status === 'published' && sources.length) {
    const host = investigation.current.businessIdentity?.domain;
    const sender = investigation.current.observations.senderDomain;
    const within = (domain, root) => root && (domain === root || domain?.endsWith('.' + root));
    if (investigation.current.relationshipSubject && within(sender, host) && sources.every(source => within(source.domain, host))) {
      status = t('relationPublisher').replace('{name}', () => investigation.current.relationshipSubject);
    }
  }
  panel.append(pill(status, relation.status));
  if (relation.domain) panel.append(element('small', relation.domain, 'muted'));
  if (relation.evidenceQuote) panel.append(element('blockquote', relation.evidenceQuote));
  else if (!sources.length) panel.append(element('p', t('relationNoEvidence'), 'muted'));
  for (const source of sources) {
    const label = sources.length === 1 ? t('relationOpen') : `${t('relationOpen')} · ${source.title || source.domain}`;
    const link = sourceLink(source, label);
    link.title = source.title || source.domain;
    panel.append(link);
  }
  return panel;
}

export function renderRelationships() {
  const map = $('relationship-map');
  const focusedCompany = map.contains(document.activeElement) && document.activeElement.closest('.relation-company')?.dataset.company;
  const { relationships = [], observations, kind } = investigation.current;
  const sender = observations.senderDomain || (kind === 'link' ? observations.domains[0] : '');
  const origin = element('div', undefined, 'relation-origin');
  origin.append(icon(kind === 'message' ? 'envelope-simple' : 'shield-check'),
    element('strong', investigation.current.relationshipSubject || t(kind === 'message' ? 'communication' : `${kind}Report`)));
  if (kind === 'message') origin.append(element('span', t('relationSender'), 'relation-role'));
  if (sender) origin.append(element('small', sender, 'muted'));
  const graph = element('div', undefined, 'relation-layout');
  graph.append(origin);
  map.replaceChildren(graph);
  if (relationships.length) {
    const collapsed = narrowRelations.matches && mapSelection.name === null;
    const hasSelection = collapsed || relationships.some(row => row.name === mapSelection.name);
    if (mapSelection.caseId !== investigation.current.id || !hasSelection) {
      mapSelection = { caseId: investigation.current.id, name: relationships[0].name };
    }
    graph.style.setProperty('--rows', relationships.length);
    const controls = [];
    function select(name) {
      mapSelection.name = name;
      for (const { button, panel, company } of controls) {
        const active = company === name;
        button.setAttribute('aria-expanded', String(active));
        panel.hidden = !active;
      }
    }
    relationships.forEach((relation, index) => {
      const branch = element('div', undefined, 'relation-branch');
      branch.classList.toggle('first', index === 0);
      branch.classList.toggle('last', index === relationships.length - 1);
      branch.style.setProperty('--row', index + 1);
      const button = element('button', undefined, 'relation-company');
      button.type = 'button';
      button.dataset.company = relation.name;
      const name = element('strong', relation.name);
      button.append(icon('buildings'), name, icon('caret-right'));
      if (relation.candidate) name.append(element('small', t('candidate'), 'muted'));
      const panel = relationshipPanel(relation);
      panel.id = 'relation-evidence-' + index;
      button.setAttribute('aria-controls', panel.id);
      button.addEventListener('click', () => {
        select(narrowRelations.matches && mapSelection.name === relation.name ? null : relation.name);
      });
      controls.push({ button, panel, company: relation.name });
      branch.append(button);
      graph.append(branch, panel);
    });
    select(mapSelection.name);
    controls.find(row => row.company === focusedCompany)?.button.focus({ preventScroll: true });
  } else {
    graph.classList.add('empty');
    if (!investigation.current.publisherDisclosure) graph.append(element('p', t('noRelations'), 'muted'));
  }
  const disclosure = investigation.current.publisherDisclosure;
  if (disclosure) map.append(element('p', t('publisherAffiliation')), element('blockquote', disclosure.quote, 'message-quote'), citationsFor([disclosure.sourceId]));
  if (relationships.some(row => row.citations?.length)) map.append(element('p', t('publishedMeaning'), 'map-note muted'));
}
