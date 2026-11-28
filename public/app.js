import { dictionaries, formatUsage, milestones } from './i18n.js';
import { attachmentLimit, documentTypes, imageByteLimit, imageTypes, textLimit } from './intake.js';
import { recommendationKeys, websiteVerdict } from './recommendations.js';

const $ = id => document.getElementById(id);
const regionCodes = ('AF AL DZ AS AD AO AI AQ AG AR AM AW AU AT AZ BS BH BD BB BY BE BZ BJ BM BT BO BQ BA BW BV BR IO BN BG BF BI CV KH CM CA KY CF TD CL CN CX CC CO KM CG CD CK CR CI HR CU CW CY CZ DK DJ DM DO EC EG SV GQ ER EE SZ ET FK FO FJ FI FR GF PF TF GA GM GE DE GH GI GR GL GD GP GU GT GG GN GW GY HT HM VA HN HK HU IS IN ID IR IQ IE IM IL IT JM JP JE JO KZ KE KI KP KR KW KG LA LV LB LS LR LY LI LT LU MO MG MW MY MV ML MT MH MQ MR MU YT MX FM MD MC MN ME MS MA MZ MM NA NR NP NL NC NZ NI NE NG NU NF MK MP NO OM PK PW PS PA PG PY PE PH PN PL PT PR QA RE RO RU RW BL SH KN LC MF PM VC WS SM ST SA SN RS SC SL SG SX SK SI SB SO ZA GS SS ES LK SD SR SJ SE CH SY TW TJ TZ TH TL TG TK TO TT TN TR TM TC TV UG UA AE GB US UM UY UZ VU VE VN VG VI WF EH YE ZM ZW').split(' ');
const tabs = ['findings', 'signals', 'relationships'];
const layout = $('investigate-view');
const market = $('market');
const content = $('content');
const fileInput = $('file');
const attachFile = $('attach-file');
const attachments = [];
const selectedLocale = localStorage.getItem('oscar-locale');
let locale = Object.hasOwn(dictionaries, selectedLocale) ? selectedLocale : 'pt-BR';
let theme = localStorage.getItem('oscar-theme') === 'dark' ? 'dark' : 'light';
let mode = 'simple';
let tab = 'findings';
let view = 'investigate';
let current = null;
let polling = null;
let submitting = false;
let pageData = null;
let errorKey = '';
let providerStatus = null;
const translatingCases = new Map();

const t = key => dictionaries[locale][key] || dictionaries[locale].server;
const timeAt = at => new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(new Date(at));
const currentFindings = () => current.locale === locale ? current.findings : current.translations[locale] ?? [];
const caseStatus = run => t(run.status === 'completed' ? (run.coverage || 'completed') : run.status);
const coverageNotes = { localComplete: 'localNote', needsSubject: 'subjectNote', lookupEmpty: 'emptyLookupNote', lookupComplete: 'sourcesNote' };

function element(tag, text, className) {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  if (className) el.className = className;
  return el;
}

function pill(text, style) { return element('span', text, `pill ${style || ''}`); }

function icon(name) {
  const image = element('span', undefined, 'icon');
  image.dataset.icon = name;
  image.setAttribute('aria-hidden', 'true');
  return image;
}

function listEntry(list, title, subtitle) {
  const entry = element('li');
  entry.append(element('strong', title));
  if (subtitle) entry.append(element('span', subtitle, 'muted'));
  list.append(entry);
  return entry;
}

function localize() {
  document.documentElement.lang = locale;
  renderTheme();
  $('language').value = locale;
  const languageNames = new Intl.DisplayNames(locale, { type: 'language' });
  for (const option of $('language').options) option.textContent = languageNames.of(option.value);
  for (const el of document.querySelectorAll('[data-t]')) el.textContent = t(el.dataset.t);
  for (const el of document.querySelectorAll('[data-label]')) el.setAttribute('aria-label', t(el.dataset.label));
  for (const el of document.querySelectorAll('[data-placeholder]')) el.placeholder = t(el.dataset.placeholder);
  content.placeholder = t('content');
  attachFile.title = t('fileHint');
  const previousMarket = market.value;
  const names = new Intl.DisplayNames(locale, { type: 'region' });
  const collator = new Intl.Collator(locale);
  const options = regionCodes.map(code => [code, names.of(code)]).sort((a, b) => collator.compare(a[1], b[1]));
  market.replaceChildren(new Option(t('anyMarket'), ''), ...options.map(([code, label]) => new Option(label, code)));
  market.value = previousMarket;
  showError(errorKey);
  render();
}

function renderTheme() {
  const light = theme === 'light';
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]').content = light ? '#f2f6fa' : '#0b1018';
  for (const button of document.querySelectorAll('[data-theme-choice]')) {
    button.setAttribute('aria-pressed', String(button.dataset.themeChoice === theme));
  }
}

function showError(key) {
  errorKey = key;
  $('form-error').hidden = !key;
  $('form-error').textContent = key ? t(key) : '';
}

function render() {
  $('mode-control').hidden = view !== 'investigate';
  for (const button of $('mode-control').children) button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
  layout.hidden = view !== 'investigate';
  $('secondary').hidden = view === 'investigate';
  layout.classList.toggle('has-detail', mode === 'detailed' && current !== null);
  $('detail').hidden = mode !== 'detailed' || current === null;
  $('characters').textContent = `${content.value.length.toLocaleString(locale)} / ${textLimit.toLocaleString(locale)}`;
  const analyzing = submitting || current?.status === 'running';
  const start = $('start');
  start.textContent = t(analyzing ? 'analyzeBusy' : 'analyzeAction');
  start.disabled = analyzing;
  start.setAttribute('aria-busy', String(analyzing));
  attachFile.disabled = analyzing;
  renderAttachments(analyzing);
  const external = $('external').checked;
  const services = external && providerStatus ? [`Keenable · ${t(providerStatus.Keenable)}`, `Gemini · ${t(providerStatus.Gemini)}`] : [];
  $('lookup-state').textContent = attachments.some(item => item.mimeType) ? t('imageConsentInfo') :
    services.length ? services.join('  /  ') : t(external ? 'lookupEnabled' : 'localModeNote');
  renderResult();
  if (current) renderDetail();
  if (view !== 'investigate') renderPage();
}

function renderResult() {
  const result = $('result-content');
  result.replaceChildren();
  $('report-button').hidden = current === null;
  if (!current) {
    result.append(element('h3', t('emptyTitle'), 'empty-title'), element('p', t('emptyText'), 'muted'));
    return;
  }
  const { status, observations } = current;
  const banner = status === 'completed' ? (websiteVerdict(current) ||
    (observations.signals.length ? 'pressure' : current.coverage === 'reviewComplete' ? 'completed' : current.coverage)) : status;
  const badge = element('h3', undefined, `result-banner ${banner}`);
  if (banner === 'siteConfirmed') badge.append(icon('check-circle'));
  badge.append(element('span', t(banner)));
  result.append(badge);
  if (current.problem) result.append(element('p', t(current.problem), 'muted'));
  if (observations.signals.length) {
    const list = element('div', undefined, 'pills');
    for (const signal of observations.signals) list.append(pill(t(signal.type), 'warn'));
    result.append(list);
  }
  if (status !== 'completed') return;

  const findings = currentFindings();
  const confirmed = findings.filter(row => row.status === 'confirmed');
  const concern = findings.find(row => row.status === 'contradicted') ?? findings.find(row => row.status === 'omitted') ??
    findings.find(row => row.status === 'unconfirmed');
  const checkNote = current.findings.length && !findings.length ? 'otherLanguage' : findings.length ? 'resultNoneConfirmed' :
    current.imageReview && current.coverage === 'needsSubject' ? 'noSources' :
    coverageNotes[current.coverage] ?? 'noFindings';
  const attention = observations.injected ? t('injection') : concern ? `${t(concern.status)} · ${concern.claim}` :
    observations.siteHost ? t('siteScope') : observations.actions.length ? `${t('requestedActions')} · ${observations.actions.map(t).join(' · ')}` :
    observations.signals.length ? t('pressure') : t('noSignals');

  const summary = element('div', undefined, 'result-summary');
  if (current.imageReview && current.locale === locale) summary.append(resultRow('evidence', 'file-text', 'imagesRead', current.imageReview));
  if (confirmed.length) {
    const list = element('ul', undefined, 'result-confirmations');
    for (const { claim, citations } of confirmed) {
      const item = element('li');
      item.append(element('p', claim));
      if (citations?.length) item.append(citationsFor(citations, true));
      list.append(item);
    }
    summary.append(resultRow('verified', 'check-circle', 'resultConfirmed', list));
  } else {
    summary.append(resultRow('evidence', 'stack', 'findings', t(checkNote)));
  }
  summary.append(
    resultRow('attention', 'warning', 'resultAttention', attention),
    resultRow('next-step', 'shield-check', 'resultNext', t('guidance')),
  );
  result.append(summary);
}

function resultRow(tone, symbol, label, content) {
  const row = element('section', undefined, `result-row ${tone}`);
  const body = element('div');
  body.append(element('h3', t(label)), typeof content === 'string' ? element('p', content) : content);
  row.append(icon(symbol), body);
  return row;
}

function renderDetail() {
  const { status, progress, events, sources, kind: caseKind, createdAt, observations } = current;
  $('case-label').textContent = `${t('case')} • ${current.id.slice(0, 8).toUpperCase()}`;
  $('case-title').textContent = t(`${caseKind}Report`);
  $('case-icon').dataset.icon = { message: 'envelope-simple', link: 'link', company: 'buildings', file: 'paperclip' }[caseKind];
  const date = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(createdAt);
  const domain = observations.siteHost || observations.senderDomain || (caseKind === 'link' ? observations.domains[0] : '');
  $('case-domain').hidden = !domain;
  $('case-domain').textContent = domain || '';
  $('case-meta').textContent = date;
  $('run-status').textContent = status === 'running' && current.external ? `${t(status)} · ${progress}%` : caseStatus(current);
  $('run-status').dataset.state = status;
  $('case-progress').hidden = status !== 'running';
  $('progress').value = progress;
  $('stop').hidden = status !== 'running';
  $('export').hidden = status === 'running';

  renderProgress(events, status);

  const sourceList = $('sources');
  $('source-heading').textContent = sources.length ? `${t('sources')} (${sources.length.toLocaleString(locale)})` : t('sources');
  sourceList.replaceChildren();
  if (!sources.length) sourceList.append(element('li', t(status === 'running' && current.external ? 'searchStarted' : 'noSources'), 'muted'));
  for (const source of sources) {
    const entry = element('li');
    entry.append(sourceLink(source), element('span', [source.title && source.title !== source.domain ? source.domain : '', source.provider].filter(Boolean).join(' · '), 'muted'));
    if (source.excerpt) {
      const details = element('details');
      details.append(element('summary', t('searchExcerpt')), element('p', source.excerpt));
      entry.append(details);
    }
    sourceList.append(entry);
  }
  renderReport();
  renderRelationships();
  renderContradictions();

  const classification = $('classification-body');
  const verdict = status === 'completed' ? (websiteVerdict(current) || (observations.signals.length ? 'pressure' : 'inconclusive')) : status;
  const symbols = { siteConfirmed: 'check-circle', contradicted: 'warning', pressure: 'warning', failed: 'warning', cancelled: 'stop' };
  const outcome = element('p', undefined, `case-verdict ${verdict}`);
  outcome.append(icon(symbols[verdict] || 'shield-check'), element('span', t(verdict)));
  classification.hidden = status === 'running';
  classification.replaceChildren(outcome);
  $('recommended-actions').replaceChildren(...recommendationKeys(current).map(key => element('li', t(key))));
  renderBusinessContacts();
}

function renderProgress(events, status) {
  const steps = events.filter(({ event, provider }) => !provider && Object.hasOwn(milestones, event));
  const timelineEntry = ({ at, event }) => {
    const item = element('li');
    const time = element('time', timeAt(at));
    time.dateTime = at;
    item.append(time, element('span', t(milestones[event])));
    return item;
  };
  const mainResult = steps.findLast(step => step.event === 'factsReviewed') || steps.at(-1);
  const preview = steps.length > 3 && status !== 'running' ? [...steps.slice(0, 2), mainResult] : steps.slice(-3);
  $('timeline').replaceChildren(...steps.map(timelineEntry));
  $('timeline-preview').replaceChildren(...preview.map(timelineEntry));

  const stages = $('stages');
  const seen = new Set(events.filter(event => !event.provider).map(event => event.event));
  const phases = [
    ['analyzeStage', true, seen.has('signals')],
    ['searchStage', current.external, seen.has('sourcesLocated'), seen.has('searchStarted') || seen.has('sources')],
    ['mapStage', Boolean(current.relationships?.length), seen.has('relationshipsMapped')],
    ['factsStage', seen.has('crosscheck'), seen.has('factsReviewed'), seen.has('crosscheck')],
    ['reportStage', true, seen.has('reportReady') || status === 'completed'],
  ];
  stages.replaceChildren();
  $('stage-heading').textContent = t(current.checklist?.length ? 'checklist' : 'monitor');
  const active = phases.findIndex(([, applies, done]) => applies && !done);
  const display = current.checklist?.length ? current.checklist : phases.map(([label, applies, done, attempted], index) => ({
    label, state: done ? 'stageDone' : applies && status === 'running' ? (index === active ? 'stageActive' : 'stagePending') : attempted ? 'stagePartial' : 'stageSkipped',
  }));
  for (const {label, state, count} of display) {
    const item = element('li', undefined, 'stage');
    item.dataset.state = state;
    const statusLabel = t(current.checklist?.length && state === 'stagePartial' ? 'checklistPartial' : state);
    item.append(element('span', t(label)), element('small', count ? `${statusLabel} · ${count}` : statusLabel));
    stages.append(item);
  }

  const technical = $('technical-events');
  const calls = events.filter(event => event.provider);
  $('technical-details').hidden = calls.length === 0;
  technical.replaceChildren();
  for (const event of calls) {
    listEntry(technical, `${timeAt(event.at)} · ${t(event.event)}`, [event.provider, ...formatUsage(event.usage, locale)].join(' · '));
  }
}

function sourceLink(source, label = source.title || source.domain) {
  const link = element('a', label);
  link.href = source.url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  return link;
}

function renderBusinessContacts() {
  const panel = $('company-contacts');
  panel.hidden = current.status !== 'completed';
  const body = $('contact-details');
  body.replaceChildren();
  if (panel.hidden) return;
  const contacts = current.businessContacts ?? [];
  if (!contacts.length) {
    const checked = current.contactCheck ?? (current.observations.siteHost && current.coverage === 'reviewComplete');
    body.append(element('p', t(checked ? 'noBusinessContacts' : 'businessContactsNotChecked'), 'muted'));
    return;
  }
  const list = element('dl', undefined, 'contact-list');
  for (const { kind, value, sourceId, label } of contacts) {
    const details = element('dd');
    details.append(['businessWebsite', 'businessPublishedWebsite'].includes(kind) ? sourceLink({ url: `https://${value}/` }, value) : element('span', value));
    const source = current.sources.find(item => item.id === sourceId);
    if (source) details.append(sourceLink(source, source.domain));
    list.append(element('dt', label ? `${t(kind)} · ${label}` : t(kind)), details);
  }
  body.append(list);
  if (current.contactCheck) {
    const missing = ['businessPhone', 'businessEmail', 'businessAddress', 'businessRegistration'].filter(kind => !contacts.some(row => row.kind === kind));
    if (missing.length) body.append(element('p', `${t('unlocatedChannels')} · ${missing.map(t).join(', ')}`, 'muted'));
  }
}

function citationsFor(ids, compact = false) {
  const list = element('ul', undefined, 'citation-list');
  for (const id of ids) {
    const source = current.sources.find(entry => entry.id === id);
    if (!source) continue;
    const item = element('li');
    const link = sourceLink(source, compact ? source.domain : undefined);
    if (compact) link.title = source.title || source.domain;
    item.append(link);
    list.append(item);
  }
  return list;
}

function renderReport() {
  const titleButtons = $('report-tabs');
  const body = $('report-body');
  if (!titleButtons.childElementCount) {
    for (const key of tabs) {
      const button = element('button');
      button.type = 'button';
      button.dataset.reportTab = key;
      button.onclick = () => { tab = key; renderReport(); };
      titleButtons.append(button);
    }
  }
  for (const button of titleButtons.children) {
    button.textContent = t(button.dataset.reportTab);
    button.setAttribute('aria-pressed', String(button.dataset.reportTab === tab));
  }
  $('relations-section').hidden = tab !== 'relationships';
  body.replaceChildren();
  if (tab === 'signals') {
    const list = element('ul', undefined, 'report-list');
    for (const signal of current.observations.signals) {
      const entry = listEntry(list, t(signal.type));
      entry.append(element('blockquote', signal.excerpt, 'message-quote'));
    }
    if (!list.childElementCount) list.append(element('li', t('noSignals'), 'muted'));
    body.append(list);
    if (current.observations.actions.length) {
      body.append(element('p', `${t('requestedActions')} · ${current.observations.actions.map(t).join(' · ')}`, 'muted'));
    }
    return;
  }
  if (tab === 'relationships') {
    const { domains, senderDomain, siteHost } = current.observations;
    const { table, rows } = reportTable(['entity', 'verification', 'evidenceColumn']);
    for (const domain of new Set([senderDomain, ...domains].filter(Boolean))) {
      const row = rows.insertRow();
      row.insertCell().textContent = domain;
      const finding = domain === siteHost && websiteVerdict(current) ? current.findings[0] : null;
      const status = finding?.status ?? 'unconfirmed';
      row.insertCell().append(pill(t(status), status));
      const evidence = row.insertCell();
      evidence.textContent = t(domain === senderDomain ? 'senderObserved' : 'observed');
      if (finding) evidence.append(citationsFor(finding.citations, true));
    }
    for (const { name, number, status, sourceId } of current.registryRecords ?? []) {
      const row = rows.insertRow();
      row.insertCell().append(element('strong', name), element('p', [number, status].filter(Boolean).join(' · '), 'muted'));
      row.insertCell().textContent = t('companyRegistry');
      row.insertCell().append(citationsFor([sourceId]));
    }
    for (const relation of current.relationships ?? current.companies.map(company => ({ ...company, status: 'unconfirmed', citations: [], candidate: true }))) {
      const row = rows.insertRow();
      row.insertCell().append(element('strong', relation.name));
      if (relation.domain) row.cells[0].append(element('p', relation.domain, 'muted'));
      row.insertCell().append(pill(t(relation.status), relation.status));
      row.insertCell().append(element('span', t(relation.candidate ? 'candidate' : 'namedInMessage')), citationsFor(relation.citations));
    }
    if (!rows.rows.length) emptyReportRow(rows, 'noDomains');
    body.append(table);
    return;
  }
  const findings = currentFindings();
  if (current.imageReview && current.locale === locale) {
    const imageReading = element('details');
    imageReading.append(element('summary', t('imagesRead')), element('p', current.imageReview));
    body.append(imageReading);
  }
  if (current.findings.length && !findings.length) {
    const id = current.id;
    const requested = locale;
    const key = `${id}:${requested}`;
    const attempt = translatingCases.get(key);
    const button = element('button', t(attempt === 'pending' ? 'translating' : 'translate'), 'outline cyan');
    button.disabled = attempt === 'pending';
    button.onclick = async () => {
      translatingCases.set(key, 'pending');
      renderReport();
      try {
        const updated = await api(`/api/cases/${id}/translation`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ locale: requested }) });
        if (current?.id === id) current = updated;
        translatingCases.delete(key);
      } catch { translatingCases.set(key, 'failed'); }
      if (current?.id === id) render();
    };
    body.append(element('p', t(attempt === 'failed' ? 'translateFail' : 'otherLanguage'), 'muted translation-hint'), button);
  } else {
    const extracted = current.status === 'completed' && current.coverage !== 'reviewComplete' ? current.observations.claimExcerpts ?? [] : [];
    const entries = findings.length ? findings : extracted.map(claim => ({ claim, status: 'unconfirmed', explanation: t('claimPending'), citations: [] }));
    const list = element('ul', undefined, 'findings-list');
    for (const finding of entries) {
      const row = element('li', undefined, `fact-entry ${finding.status}`);
      const heading = element('div', undefined, 'fact-heading');
      heading.append(icon(finding.status === 'confirmed' ? 'check-circle' : 'warning'), element('h3', finding.claim),
        pill(t(finding.status === 'confirmed' ? 'factConfirmed' : finding.status), finding.status));
      const evidence = element('div', undefined, 'fact-evidence');
      evidence.append(element('strong', t('factEvidence')), element('p', finding.explanation || t('insufficientQuote')), citationsFor(finding.citations));
      row.append(heading, evidence);
      list.append(row);
    }
    if (entries.length) body.append(list);
    else body.append(element('p', t(current.status === 'running' ? 'running' : coverageNotes[current.coverage] || 'noFindings'), 'muted'));
  }

  const commercial = element('details', undefined, 'commercial');
  commercial.append(element('summary', t('commercial')));
  const answers = element('ul', undefined, 'report-list');
  for (const [topic, row] of Object.entries(current.commercial)) {
    const item = listEntry(answers, t(topic));
    const style = { yes: 'confirmed', verifyClaims: 'warn', commercialIndication: 'warn' }[row.answer];
    item.append(pill(t(row.answer), style));
    if (row.reason) item.append(element('p', t(row.reason), 'muted'));
    if (row.excerpt) item.append(element('blockquote', row.excerpt, 'message-quote'));
    item.append(citationsFor(row.citations));
  }
  commercial.append(answers);
  body.append(commercial);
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

function renderRelationships() {
  const map = $('relationship-map');
  const { relationships = [], observations, kind: currentKind } = current;
  const label = element('div', undefined, 'map-node map-origin');
  const sender = observations.senderDomain || (currentKind === 'link' ? observations.domains[0] : '');
  label.append(icon(currentKind === 'message' ? 'envelope-simple' : 'shield-check'), element('strong', t(currentKind === 'message' ? 'communication' : `${currentKind}Report`)));
  if (sender) label.append(element('span', sender, 'muted'));
  map.replaceChildren(label);
  const disclosure = current.publisherDisclosure;
  if (disclosure) {
    map.append(element('p', t('publisherAffiliation')), element('blockquote', disclosure.quote, 'message-quote'), citationsFor([disclosure.sourceId]));
  }
  if (!relationships.length) {
    if (!disclosure) map.append(element('p', t('noRelations'), 'muted map-empty'));
    return;
  }

  const branches = element('ul', undefined, 'map-branches');
  for (const relation of relationships) {
    const branch = element('li', undefined, 'map-branch');
    branch.dataset.status = relation.status;
    const node = element('div', undefined, 'map-node');
    node.append(icon('buildings'), element('strong', relation.name), element('span', t(relation.candidate ? 'candidate' : 'namedInMessage'), 'muted'));
    if (relation.domain) node.append(element('span', relation.domain, 'muted'));
    node.append(pill(t(relation.status === 'confirmed' ? 'confirmedRelation' : relation.status), relation.status));
    if (relation.citations.length) node.append(citationsFor(relation.citations, true));
    branch.append(node);
    branches.append(branch);
  }
  const legend = element('ul', undefined, 'map-legend');
  for (const status of ['confirmed', 'published', 'unconfirmed']) {
    const item = element('li', t(status === 'confirmed' ? 'confirmedRelation' : status));
    item.dataset.status = status;
    legend.append(item);
  }
  map.append(branches, legend);
  if (relationships.some(relation => relation.citations.length)) map.append(element('p', t('publishedMeaning'), 'map-note muted'));
}

function renderContradictions() {
  const body = $('contradiction-body');
  const rows = currentFindings().filter(finding => finding.status === 'contradicted' || finding.status === 'omitted');
  body.replaceChildren();
  if (!rows.length) {
    const key = current.findings.length && !currentFindings().length ? 'otherLanguage' : current.coverage !== 'reviewComplete' ? 'contradictionsPending' : 'noContradictions';
    body.append(element('p', t(key), 'muted'));
    return;
  }
  const list = element('ul', undefined, 'report-list');
  for (const row of rows) {
    listEntry(list, row.claim, row.explanation).append(citationsFor(row.citations));
  }
  body.append(list);
}

function renderPage() {
  $('secondary-title').textContent = t(view);
  const panel = $('secondary-content');
  panel.replaceChildren();
  if (view === 'help') {
    panel.append(element('p', t('helpText')), element('p', t('helpSafety')));
    return;
  }
  if (pageData === null) { panel.append(element('p', t('running'), 'muted')); return; }
  if (pageData.error) { panel.append(element('p', t('server'), 'error')); return; }
  const list = element('ul', undefined, 'report-list');
  if (view === 'integrations') {
    panel.append(element('p', t('integrationInfo'), 'muted'));
    for (const [name, status] of Object.entries(pageData)) listEntry(list, name, t(status));
  } else {
    if (!pageData.length) list.append(element('li', t('noCases'), 'muted'));
    for (const record of pageData) {
      const entry = listEntry(list, `${t(record.kind)} · ${caseStatus(record)}`, timeAt(record.createdAt));
      const button = element('button', t('openCase'), 'outline cyan');
      button.type = 'button';
      button.onclick = () => void openCase(record.id);
      entry.append(button);
    }
  }
  panel.append(list);
}

async function api(path, options) {
  const response = await fetch(path, options);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error === 'capacity' || data.error === 'invalid' ? data.error : 'server');
  return data;
}

async function navigate(next) {
  view = next;
  pageData = null;
  for (const button of document.querySelectorAll('[data-view]')) {
    if (button.dataset.view === next) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  }
  render();
  if (next === 'history' || next === 'integrations') {
    const data = await api(next === 'history' ? '/api/cases' : '/api/status').catch(() => ({ error: true }));
    if (view === next) { pageData = data; renderPage(); }
  }
}

async function openCase(id) {
  try {
    current = await api(`/api/cases/${id}`);
    mode = 'detailed';
    tab = 'findings';
    await navigate('investigate');
    schedulePoll();
  } catch { pageData = { error: true }; render(); }
}

function schedulePoll() {
  clearTimeout(polling);
  if (current?.status !== 'running') return;
  const id = current.id;
  polling = setTimeout(async () => {
    try {
      const update = await api(`/api/cases/${id}`);
      if (current?.id !== id || current.status !== 'running') return;
      const changed = update.status !== current.status || update.events.length !== current.events.length;
      current = update;
      if (changed) render();
      schedulePoll();
    } catch {
      if (current?.id === id && current.status === 'running') { showError('server'); schedulePoll(); }
    }
  }, 600);
}

// Initialize the session before UI requests that may run in parallel.
const sessionReady = api('/api/status').then(status => { providerStatus = status; render(); }).catch(() => null);
for (const button of document.querySelectorAll('[data-view]')) {
  button.onclick = async () => { await sessionReady; await navigate(button.dataset.view); };
}
for (const button of $('mode-control').children) button.onclick = () => { mode = button.dataset.mode; render(); };
for (const button of document.querySelectorAll('[data-theme-choice]')) {
  button.onclick = () => {
    theme = button.dataset.themeChoice;
    localStorage.setItem('oscar-theme', theme);
    renderTheme();
  };
}
$('report-button').onclick = () => { mode = 'detailed'; render(); };
$('language').onchange = event => { locale = event.target.value; localStorage.setItem('oscar-locale', locale); localize(); };
function contentChanged() {
  $('external').checked = false;
  if (current?.status === 'completed' || current?.status === 'failed' || current?.status === 'cancelled') current = null;
  showError('');
  render();
}

function renderAttachments(disabled) {
  const list = $('attachments');
  list.hidden = attachments.length === 0;
  list.replaceChildren(...attachments.map(({ file, preview }, index) => {
    const item = element('li', undefined, 'attachment');
    const thumbnail = preview ? element('img') : icon('file-text');
    if (preview) { thumbnail.src = preview; thumbnail.alt = ''; }
    const name = element('span', file.name);
    name.title = file.name;
    const remove = element('button', undefined, 'attach-file');
    remove.type = 'button';
    remove.disabled = disabled;
    remove.setAttribute('aria-label', `${t('removeAttachment')} ${file.name}`);
    remove.append(icon('x'));
    remove.onclick = () => {
      if (preview) URL.revokeObjectURL(preview);
      attachments.splice(index, 1);
      contentChanged();
      attachFile.focus();
    };
    item.append(thumbnail, name, remove);
    return item;
  }));
}

function addAttachments(files) {
  if (!files.length || attachFile.disabled) return;
  if (files.length + attachments.length > attachmentLimit) return showError('attachmentLimit');
  const incoming = files.map(file => {
    const extension = file.name.split('.').at(-1).toLowerCase();
    const mimeType = Object.values(imageTypes).includes(file.type) ? file.type :
      Object.hasOwn(imageTypes, extension) ? imageTypes[extension] : '';
    const documentType = Object.hasOwn(documentTypes, extension) ? extension : '';
    const supported = mimeType || documentType ? file.size <= imageByteLimit : /\.(txt|eml|md|csv|json)$/i.test(file.name) && file.size <= 45_000;
    return { file, mimeType, documentType, supported: Boolean(file.size && supported) };
  });
  if (incoming.some(item => !item.supported)) return showError('attachmentError');
  for (const { file, mimeType, documentType } of incoming) {
    attachments.push({ file, mimeType, documentType, preview: mimeType ? URL.createObjectURL(file) : '' });
  }
  contentChanged();
}

function attachmentData(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(',')[1]);
    reader.onerror = () => reject(new Error('attachmentError'));
    reader.readAsDataURL(file);
  });
}

content.oninput = contentChanged;
content.onpaste = event => {
  const clipboard = event.clipboardData;
  if (!clipboard) return;
  const files = clipboard.files.length ? [...clipboard.files] :
    [...clipboard.items].filter(item => item.kind === 'file').map(item => item.getAsFile()).filter(Boolean);
  if (!files.length || attachFile.disabled) return;
  event.preventDefault();
  const text = clipboard.getData('text/plain');
  if (text) {
    const remaining = textLimit - (content.value.length - content.selectionEnd + content.selectionStart);
    content.setRangeText(text.slice(0, remaining), content.selectionStart, content.selectionEnd, 'end');
    contentChanged();
  }
  addAttachments(files);
};
$('external').onchange = () => { if (errorKey === 'imageConsent') showError(''); render(); };
attachFile.onclick = () => fileInput.click();
fileInput.onchange = () => {
  const files = [...fileInput.files];
  fileInput.value = '';
  addAttachments(files);
};
$('intake').onsubmit = async event => {
  event.preventDefault();
  if (submitting || current?.status === 'running') return;
  const payload = { content: content.value, kind: 'message', subject: $('subject').value,
    locale, market: market.value, external: $('external').checked };
  if (!payload.content.trim() && !attachments.length) { showError('invalid'); content.focus(); return; }
  if (attachments.some(item => item.mimeType) && !payload.external) { showError('imageConsent'); $('external').focus(); return; }
  submitting = true;
  showError('');
  render();
  try {
    payload.documents = await Promise.all(attachments.filter(item => !item.mimeType && !item.documentType).map(item => item.file.text()));
    if (payload.documents.some(text => !text.trim() || text.includes('\0')) ||
        [payload.content, ...payload.documents].filter(Boolean).join('\n\n').length > textLimit) throw new Error('fileError');
    payload.images = await Promise.all(attachments.filter(item => item.mimeType).map(async ({ file, mimeType }) =>
      ({ mimeType, data: await attachmentData(file) })));
    payload.files = await Promise.all(attachments.filter(item => item.documentType && !item.mimeType).map(async ({ file, documentType }) =>
      ({ type: documentType, data: await attachmentData(file) })));
    await sessionReady;
    current = await api('/api/cases', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) });
    tab = 'findings';
    schedulePoll();
  } catch (error) { showError(error.message); }
  finally { submitting = false; render(); }
};
$('stop').onclick = async () => {
  if (current?.status !== 'running') return;
  try { current = await api(`/api/cases/${current.id}`, { method: 'DELETE' }); render(); schedulePoll(); }
  catch { showError('server'); }
};
for (const button of $('export').querySelectorAll('button[data-format]')) {
  button.onclick = async () => {
    if (!current || current.status === 'running') return;
    const { id } = current;
    const { format } = button.dataset;
    $('export-status').textContent = '';
    button.disabled = true;
    button.setAttribute('aria-busy', 'true');
    try {
      const response = await fetch(`/api/cases/${id}/export/${format}?locale=${locale}`);
      if (!response.ok) throw new Error('Export failed');
      const url = URL.createObjectURL(await response.blob());
      const link = element('a');
      link.href = url;
      link.download = `soteria-${id}.${format}`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch {
      if (current?.id === id) $('export-status').textContent = t('server');
    } finally {
      button.disabled = false;
      button.removeAttribute('aria-busy');
    }
  };
}

localize();
