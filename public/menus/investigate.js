import { $, element, icon } from '../ui/dom.js';
import { locale, t } from '../ui/language.js';
import { investigation } from '../investigation/state.js';
import { attachmentLimit, documentTypes, imageByteLimit, imageTypes, textLimit } from '../../shared/intake.js';
import { api, providerStatus, sessionReady } from '../ui/api.js';
import { renderHomeTimeline, renderResult } from '../investigation/summary.js';
import { renderDetail } from '../investigation/detail.js';
import { memory } from '../ui/memory.js';
import { readPatterns, rememberPatterns } from '../pattern-memory.js';

const regionCodes = ('AF AL DZ AS AD AO AI AQ AG AR AM AW AU AT AZ BS BH BD BB BY BE BZ BJ BM BT BO BQ BA BW BV BR IO BN BG BF BI CV KH CM CA KY CF TD CL CN CX CC CO KM CG CD CK CR CI HR CU CW CY CZ DK DJ DM DO EC EG SV GQ ER EE SZ ET FK FO FJ FI FR GF PF TF GA GM GE DE GH GI GR GL GD GP GU GT GG GN GW GY HT HM VA HN HK HU IS IN ID IR IQ IE IM IL IT JM JP JE JO KZ KE KI KP KR KW KG LA LV LB LS LR LY LI LT LU MO MG MW MY MV ML MT MH MQ MR MU YT MX FM MD MC MN ME MS MA MZ MM NA NR NP NL NC NZ NI NE NG NU NF MK MP NO OM PK PW PS PA PG PY PE PH PN PL PT PR QA RE RO RU RW BL SH KN LC MF PM VC WS SM ST SA SN RS SC SL SG SX SK SI SB SO ZA GS SS ES LK SD SR SJ SE CH SY TW TJ TZ TH TL TG TK TO TT TN TR TM TC TV UG UA AE GB US UM UY UZ VU VE VN VG VI WF EH YE ZM ZW').split(' ');
const layout = $('investigate-view');
const market = $('market');
const content = $('content');
const fileInput = $('file');
const attachFile = $('attach-file');
const stopButtons = [$('stop-simple'), $('stop')];
const attachments = [];
let polling = null;
let submitting = false;
let stoppingCase = null;
let errorKey = '';

function localizeHome() {
  content.placeholder = t('content');
  attachFile.title = t('fileHint');
  const previousMarket = market.value;
  const names = new Intl.DisplayNames(locale, { type: 'region' });
  const collator = new Intl.Collator(locale);
  const options = regionCodes.map(code => [code, names.of(code)]).sort((a, b) => collator.compare(a[1], b[1]));
  market.replaceChildren(new Option(t('anyMarket'), ''), ...options.map(([code, label]) => new Option(label, code)));
  market.value = previousMarket;
  showError(errorKey);
}
function showError(key) {
  errorKey = key;
  $('form-error').hidden = !key;
  $('form-error').textContent = key ? t(key) : '';
}

function render() {
  for (const button of $('mode-control').children) button.setAttribute('aria-pressed', String(button.dataset.mode === investigation.mode));
  layout.classList.toggle('has-detail', investigation.mode === 'detailed' && investigation.current !== null);
  $('detail').hidden = investigation.mode !== 'detailed' || investigation.current === null;
  $('characters').textContent = `${content.value.length.toLocaleString(locale)} / ${textLimit.toLocaleString(locale)}`;
  const running = investigation.current?.status === 'running';
  const analyzing = submitting || running;
  const start = $('start');
  start.textContent = t(analyzing ? 'analyzeBusy' : 'analyzeAction');
  start.disabled = analyzing;
  start.setAttribute('aria-busy', String(analyzing));
  $('stop-simple').dataset.active = String(running);
  $('stop').hidden = !running;
  for (const button of stopButtons) button.disabled = !running || stoppingCase === investigation.current.id;
  attachFile.disabled = analyzing;
  renderAttachments(analyzing);
  const external = $('external').checked;
  $('soteria-badge').dataset.online = String(external);
  const soteriaMode = t(external ? 'soteriaOnline' : 'soteriaLocal');
  if ($('soteria-mode').textContent !== soteriaMode) $('soteria-mode').textContent = soteriaMode;
  const modelReady = external && providerStatus?.Gemini === 'configured';
  $('model-ready').hidden = !modelReady;
  const services = external && providerStatus ? [`Keenable · ${t(providerStatus.Keenable)}`,
    ...(modelReady ? [] : [`Gemini · ${t(providerStatus.Gemini)}`])] : [];
  $('lookup-state').textContent = attachments.some(item => item.mimeType) ? t('imageConsentInfo') :
    services.length ? services.join('  /  ') : t(external ? 'lookupEnabled' : 'localModeNote');
  $('threat-limits').hidden = !['Google Safe Browsing', 'Google Web Risk'].some(name => providerStatus?.[name] === 'configured');
  $('threat-limits').textContent = t('threatLimits');
  renderHomeTimeline();
  renderResult();
  if (investigation.current) renderDetail();
}
function schedulePoll() {
  clearTimeout(polling);
  if (investigation.current?.status !== 'running') return;
  const id = investigation.current.id;
  polling = setTimeout(async () => {
    try {
      const update = await api(`/api/cases/${id}`);
      if (investigation.current?.id !== id || investigation.current.status !== 'running') return;
      const changed = update.status !== investigation.current.status || update.events.length !== investigation.current.events.length;
      investigation.current = update;
      if (update.status !== 'running') saveCasePatterns(update);
      if (changed) render();
      schedulePoll();
    } catch {
      if (investigation.current?.id === id && investigation.current.status === 'running') { showError('server'); schedulePoll(); }
    }
  }, 600);
}

function saveCasePatterns(run) {
  if (run.id !== memory.memoryCase) return;
  memory.memoryCase = null;
  if (memory.memoryEnabled && run.status === 'completed' && run.memoryTags?.length) {
    void rememberPatterns(run.memoryTags).catch(() => {});
  }
}
for (const button of $('mode-control').children) button.onclick = () => { investigation.mode = button.dataset.mode; render(); };
$('report-button').onclick = () => { investigation.mode = 'detailed'; render(); };
$('audit-download').onclick = () => {
  $('export').open = true;
  $('export').querySelector('summary').focus();
};
function contentChanged() {
  $('external').checked = false;
  if (investigation.current?.status === 'completed' || investigation.current?.status === 'failed' || investigation.current?.status === 'cancelled') investigation.current = null;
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
  if (submitting || investigation.current?.status === 'running') return;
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
    if (memory.memoryEnabled && providerStatus?.RDAP && payload.external) {
      payload.memoryFacts = await readPatterns().catch(() => []);
    }
    investigation.current = await api('/api/cases', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) });
    memory.memoryCase = memory.memoryEnabled ? investigation.current.id : null;
    if (investigation.current.status !== 'running') saveCasePatterns(investigation.current);
    investigation.tab = 'findings';
    schedulePoll();
  } catch (error) { showError(error.message); }
  finally { submitting = false; render(); }
};
for (const button of stopButtons) button.onclick = async () => {
  if (investigation.current?.status !== 'running' || stoppingCase === investigation.current.id) return;
  const id = investigation.current.id;
  stoppingCase = id;
  render();
  try {
    const stopped = await api(`/api/cases/${id}`, { method: 'DELETE' });
    if (investigation.current?.id === id) investigation.current = stopped;
  } catch { showError('server'); }
  finally {
    if (stoppingCase === id) stoppingCase = null;
    render();
    schedulePoll();
  }
};
for (const button of $('export').querySelectorAll('button[data-format]')) {
  button.onclick = async () => {
    if (!investigation.current || investigation.current.status === 'running') return;
    const { id } = investigation.current;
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
      if (investigation.current?.id === id) $('export-status').textContent = t('server');
    } finally {
      button.disabled = false;
      button.removeAttribute('aria-busy');
    }
  };
}

document.addEventListener('soteria-translation', render);
export default {
  localize: localizeHome, render,
  load: ({ id } = {}) => id ? api('/api/cases/' + encodeURIComponent(id)) : undefined,
  enter(record) {
    if (record) {
      investigation.current = record;
      investigation.mode = 'detailed';
      investigation.tab = 'findings';
      schedulePoll();
    }
  },
};
