import { dictionaries, examples } from './i18n.js';

const $ = id => document.getElementById(id);
const regionCodes = ('AF AL DZ AS AD AO AI AQ AG AR AM AW AU AT AZ BS BH BD BB BY BE BZ BJ BM BT BO BQ BA BW BV BR IO BN BG BF BI CV KH CM CA KY CF TD CL CN CX CC CO KM CG CD CK CR CI HR CU CW CY CZ DK DJ DM DO EC EG SV GQ ER EE SZ ET FK FO FJ FI FR GF PF TF GA GM GE DE GH GI GR GL GD GP GU GT GG GN GW GY HT HM VA HN HK HU IS IN ID IR IQ IE IM IL IT JM JP JE JO KZ KE KI KP KR KW KG LA LV LB LS LR LY LI LT LU MO MG MW MY MV ML MT MH MQ MR MU YT MX FM MD MC MN ME MS MA MZ MM NA NR NP NL NC NZ NI NE NG NU NF MK MP NO OM PK PW PS PA PG PY PE PH PN PL PT PR QA RE RO RU RW BL SH KN LC MF PM VC WS SM ST SA SN RS SC SL SG SX SK SI SB SO ZA GS SS ES LK SD SR SJ SE CH SY TW TJ TZ TH TL TG TK TO TT TN TR TM TC TV UG UA AE GB US UM UY UZ VU VE VN VG VI WF EH YE ZM ZW').split(' ');
const tabs = ['findings', 'signals', 'relationships'];
const layout = $('investigate-view');
const market = $('market');
const content = $('content');
const selectedLocale = localStorage.getItem('oscar-locale');
let locale = Object.hasOwn(dictionaries, selectedLocale) ? selectedLocale : 'pt-BR';
let theme = localStorage.getItem('oscar-theme') === 'light' ? 'light' : 'dark';
let kind = 'message';
let mode = 'simple';
let tab = 'findings';
let view = 'investigate';
let current = null;
let polling = null;
let submitting = false;
let pageData = null;
let errorKey = '';
let exampleSubject = false;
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
  document.querySelector('meta[name="theme-color"]').content = light ? '#f4f6f7' : '#0b1014';
  $('theme-switch').setAttribute('aria-label', t(light ? 'useDark' : 'useLight'));
  $('theme-switch').firstElementChild.dataset.icon = light ? 'moon' : 'sun';
}

function showError(key) {
  errorKey = key;
  $('form-error').hidden = !key;
  $('form-error').textContent = key ? t(key) : '';
}

function render() {
  $('mode-label').textContent = t(mode);
  $('mode-action').textContent = t(mode === 'simple' ? 'toDetailed' : 'toSimple');
  $('mode-switch').hidden = view !== 'investigate';
  layout.hidden = view !== 'investigate';
  $('secondary').hidden = view === 'investigate';
  layout.classList.toggle('has-detail', mode === 'detailed' && current !== null);
  $('detail').hidden = mode !== 'detailed' || current === null;
  $('characters').textContent = `${content.value.length.toLocaleString(locale)} / ${Number(10_000).toLocaleString(locale)}`;
  $('start').disabled = submitting || current?.status === 'running';
  const external = $('external').checked;
  $('start-label').textContent = t(external ? 'startLookup' : 'startLocal');
  const services = external && providerStatus ? [`Keenable · ${t(providerStatus.Keenable)}`, `Gemini · ${t(providerStatus.Gemini)}`] : [];
  $('lookup-state').textContent = services.length ? services.join('  /  ') : t(external ? 'lookupEnabled' : 'localModeNote');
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
  const { status, observations, sources } = current;
  const findings = currentFindings();
  const banner = status === 'completed' ? (current.coverage === 'localComplete' || current.coverage === 'needsSubject' || current.coverage === 'lookupEmpty' ? current.coverage : (observations.signals.length ? 'pressure' : 'inconclusive')) : status;
  result.append(element('h3', t(banner), `result-banner ${banner}`));
  const note = status === 'completed' ? coverageNotes[current.coverage] : null;
  if (note) result.append(element('p', t(note), 'muted'));
  if (observations.signals.length) {
    const list = element('div', undefined, 'pills');
    for (const signal of observations.signals) list.append(pill(t(signal.type), 'warn'));
    result.append(list);
  } else if (status === 'completed') {
    result.append(element('p', t('noSignals'), 'muted'));
  }
  if (observations.injected) result.append(element('p', t('injection'), 'muted'));
  if (findings.length) {
    result.append(element('p', findings[0].explanation, 'finding-summary'));
  } else if (!note && status === 'completed' && sources.length) {
    result.append(element('p', t('sourceLimit'), 'muted'));
  }
  const guidance = element('div', undefined, 'guidance');
  guidance.append(element('strong', t('safeActions')), element('p', t('guidance')));
  result.append(guidance);
}

function renderDetail() {
  const { status, progress, events, sources, kind: caseKind, createdAt } = current;
  $('case-title').textContent = `${t(caseKind)} · ${new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(createdAt)}`;
  $('run-status').textContent = status === 'running' && current.external ? `${t(status)} · ${progress}%` : caseStatus(current);
  $('progress').hidden = status !== 'running' || !current.external;
  $('progress').value = progress;
  $('stop').hidden = status !== 'running';
  $('export').hidden = status === 'running';

  const timeline = $('timeline');
  timeline.replaceChildren();
  for (const event of events) {
    const usage = Object.entries(event.usage ?? {}).flatMap(([key, value]) => {
      if (value === null || value === undefined) return [];
      const names = { inputTokens: 'tokensIn', outputTokens: 'tokensOut', thinkingTokens: 'thinkingTokens', results: 'evidenceCount', costUsd: 'cost', credits: 'credits', remaining: 'remaining' };
      if (!names[key]) return key === 'status' ? [`HTTP ${value}`] : [];
      const display = key === 'costUsd' ? new Intl.NumberFormat(locale, { style: 'currency', currency: 'USD', maximumFractionDigits: 6 }).format(value) : value.toLocaleString(locale);
      return [`${t(names[key])} ${display}`];
    });
    listEntry(timeline, `${timeAt(event.at)}  ${t(event.event)}`, [event.provider, ...usage].filter(Boolean).join(' · '));
  }

  const sourceList = $('sources');
  sourceList.replaceChildren();
  if (!sources.length) sourceList.append(element('li', t(current.coverage === 'localComplete' ? 'localNote' : 'noSources'), 'muted'));
  for (const source of sources) {
    const entry = element('li');
    const link = element('a', `${source.id} · ${source.domain}`);
    link.href = source.url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    entry.append(link, element('span', source.provider, 'muted'));
    if (source.excerpt) {
      const details = element('details');
      details.append(element('summary', t('original')), element('p', source.excerpt));
      entry.append(details);
    }
    sourceList.append(entry);
  }
  renderReport();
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
  body.replaceChildren();
  if (tab === 'signals') {
    const list = element('ul', undefined, 'report-list');
    for (const signal of current.observations.signals) {
      const entry = listEntry(list, t(signal.type));
      const details = element('details');
      details.append(element('summary', t('original')), element('p', signal.excerpt));
      entry.append(details);
    }
    if (!list.childElementCount) list.append(element('li', t('noSignals'), 'muted'));
    body.append(list);
    if (current.observations.actions.length) {
      body.append(element('p', `${t('requestedActions')} · ${current.observations.actions.map(t).join(' · ')}`, 'muted'));
    }
    return;
  }
  if (tab === 'relationships') {
    const list = element('ul', undefined, 'report-list relation-list');
    for (const domain of current.observations.domains) listEntry(list, domain, t('observed'));
    for (const row of current.companies) listEntry(list, row.name, [t('candidate'), row.domain].filter(Boolean).join(' · '));
    if (!list.childElementCount) list.append(element('li', t('noDomains'), 'muted'));
    body.append(list);
    return;
  }
  const commercial = element('details', undefined, 'commercial');
  commercial.append(element('summary', t('commercial')));
  const answers = element('ul', undefined, 'report-list');
  for (const [topic, row] of Object.entries(current.commercial)) {
    const answer = listEntry(answers, t(topic), t(row.answer));
    if (row.citations.length) answer.append(element('span', row.citations.join(' · '), 'citations'));
  }
  commercial.append(answers);
  body.append(commercial);
  if (!current.findings.length) {
    body.append(element('p', t(coverageNotes[current.coverage] || 'noFindings'), 'muted'));
    return;
  }
  const findings = currentFindings();
  if (!findings.length) {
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
    return;
  }
  const list = element('ul', undefined, 'report-list');
  for (const finding of findings) {
    const row = listEntry(list, finding.claim);
    row.append(pill(t(finding.status), finding.status), element('p', finding.explanation, 'muted'));
    if (finding.citations.length) row.append(element('span', finding.citations.join(' · '), 'citations'));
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

function chooseKind(next) {
  kind = next;
  $('file-field').hidden = kind !== 'file';
  for (const button of document.querySelectorAll('[data-kind]')) button.setAttribute('aria-pressed', String(button.dataset.kind === kind));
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
for (const button of document.querySelectorAll('[data-kind]')) button.onclick = () => chooseKind(button.dataset.kind);
$('mode-switch').onclick = () => { mode = mode === 'simple' ? 'detailed' : 'simple'; render(); };
$('theme-switch').onclick = () => {
  theme = theme === 'dark' ? 'light' : 'dark';
  localStorage.setItem('oscar-theme', theme);
  renderTheme();
};
$('report-button').onclick = () => { mode = 'detailed'; render(); };
$('language').onchange = event => { locale = event.target.value; localStorage.setItem('oscar-locale', locale); localize(); };
function contentChanged() {
  if (exampleSubject) $('subject').value = '';
  exampleSubject = false;
  $('external').checked = false;
  if (current?.status === 'completed' || current?.status === 'failed' || current?.status === 'cancelled') current = null;
  showError('');
  render();
}
content.oninput = contentChanged;
$('subject').oninput = () => { exampleSubject = false; };
$('external').onchange = render;
$('example').onclick = () => {
  chooseKind('message');
  content.value = examples[locale];
  contentChanged();
  $('subject').value = 'UPS';
  exampleSubject = true;
};
$('file').onchange = async event => {
  const file = event.target.files[0];
  if (!file) return;
  try {
    if (file.size > 45_000 || !/\.(txt|eml|md|csv|json)$/i.test(file.name)) throw new Error('file');
    const text = await file.text();
    if (text.length > 10_000 || text.includes('\0')) throw new Error('file');
    content.value = text;
    contentChanged();
  } catch { showError('fileError'); }
};
$('intake').onsubmit = async event => {
  event.preventDefault();
  if (submitting || current?.status === 'running') return;
  submitting = true;
  showError('');
  render();
  try {
    await sessionReady;
    current = await api('/api/cases', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({
      content: content.value, kind, subject: $('subject').value, locale, market: market.value, external: $('external').checked,
    }) });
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
$('export').onclick = () => {
  const audit = { format: 'oscar-global-shield-audit-v1', id: current.id, createdAt: current.createdAt, status: current.status, coverage: current.coverage, events: current.events,
    sources: current.sources.map(({ id, domain, provider }) => ({ id, domain, provider })) };
  const url = URL.createObjectURL(new Blob([JSON.stringify(audit, null, 2)], { type: 'application/json' }));
  const link = element('a');
  link.href = url;
  link.download = `soteria-${current.id}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
};

localize();
