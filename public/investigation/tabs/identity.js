import { investigation } from '../state.js';
import { t } from '../../ui/language.js';
import { element, pill } from '../../ui/dom.js';
import { citationsFor } from '../presentation.js';
import { websiteVerdict } from '../../../shared/recommendations.js';

export function renderIdentity(body) {
  const { domains, senderDomain, siteHost } = investigation.current.observations;
  const { table, rows } = reportTable(['entity', 'verification', 'evidenceColumn']);
  for (const domain of investigation.current.corporateDomains ?? new Set([senderDomain, ...domains].filter(Boolean))) {
    const row = rows.insertRow();
    row.insertCell().textContent = domain;
    const finding = domain === siteHost && websiteVerdict(investigation.current) ? investigation.current.findings[0] : null;
    const published = investigation.current.corporateDomains && investigation.current.businessContacts?.find(row => row.kind === 'businessPublishedWebsite' &&
      (row.value === domain || row.value.endsWith('.' + domain)));
    const identity = investigation.current.businessIdentity?.domain === domain ? investigation.current.businessIdentity : null;
    const status = finding?.status ?? (identity ? 'confirmed' : published ? 'published' : 'unconfirmed');
    row.insertCell().append(pill(t(status), status));
    const evidence = row.insertCell();
    evidence.textContent = t(identity ? 'corporateIdentity' : published ? 'businessPublishedWebsite' : domain === senderDomain ? 'senderObserved' : 'observed');
    if (identity || published) evidence.append(citationsFor(identity?.citations ?? [published.sourceId], true));
    if (finding) evidence.append(citationsFor(finding.citations, true));
  }
  for (const { name, number, status, sourceId } of investigation.current.registryRecords ?? []) {
    const row = rows.insertRow();
    row.insertCell().append(element('strong', name), element('p', [number, status].filter(Boolean).join(' · '), 'muted'));
    row.insertCell().textContent = t('companyRegistry');
    row.insertCell().append(citationsFor([sourceId]));
  }
  for (const relation of investigation.current.relationships ?? investigation.current.companies.map(company => ({ ...company, status: 'unconfirmed', citations: [], candidate: true }))) {
    const row = rows.insertRow();
    row.insertCell().append(element('strong', relation.name));
    if (relation.domain) row.cells[0].append(element('p', relation.domain, 'muted'));
    row.insertCell().append(pill(t(relation.status), relation.status));
    row.insertCell().append(element('span', t(relation.candidate ? 'candidate' : 'namedInMessage')), citationsFor(relation.citations));
  }
  if (!rows.rows.length) emptyReportRow(rows, 'noDomains');
  body.append(table);
}

function reportTable(columns) {
  const table = element('table', undefined, 'report-table');
  const header = table.createTHead().insertRow();
  for (const column of columns) {
    const cell = element('th', t(column));
    cell.scope = 'col';
    header.append(cell);
  }
  return { table, rows: table.createTBody() };
}

function emptyReportRow(rows, message) {
  const cell = rows.insertRow().insertCell();
  cell.colSpan = 3;
  cell.append(element('p', t(message), 'muted'));
}
