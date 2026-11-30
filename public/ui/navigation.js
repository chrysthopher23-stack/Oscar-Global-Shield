import { $, element, icon } from './dom.js';
import { sessionReady } from './api.js';
import { locale, t } from './language.js';

export function createNavigation(menus) {
  const registry = new Map(menus.map(menu => [menu.id, menu]));
  if (!menus.length || registry.size !== menus.length) throw new Error('Invalid menu registry');
  const nav = document.querySelector('.navigation');
  const panel = $('secondary-content');
  let selected = menus[0];
  let generation = 0;
  let loading = false;
  let failed = false;
  let data;
  let feature;
  let localized;
  for (const menu of menus) {
    const button = element('button');
    button.type = 'button';
    button.dataset.view = menu.id;
    const label = element('span');
    label.dataset.t = menu.label;
    button.append(icon(menu.icon), label);
    button.onclick = async () => { await sessionReady; await navigate(menu.id); };
    nav.append(button);
  }

  function refresh() {
    for (const button of nav.children) {
      if (button.dataset.view === selected.id) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    }
    const workspaceReady = selected.workspace && feature && !failed;
    for (const menu of menus) {
      for (const id of [menu.workspace, menu.controls].filter(Boolean)) $(id).hidden = !(workspaceReady && selected === menu);
    }
    $('secondary').hidden = Boolean(workspaceReady);
    panel.setAttribute('aria-busy', String(loading && !failed));
    try {
      if (feature && !failed && localized !== locale) {
        feature.localize?.();
        localized = locale;
      }
      if (workspaceReady) { feature.render(); return; }
      $('secondary-title').replaceChildren(icon(selected.icon), t(selected.label));
      panel.replaceChildren();
      if (!feature || loading || failed) panel.append(element('p', t(failed ? 'server' : 'running'), failed ? 'error' : 'muted'));
      else feature.render({ panel, data, navigate, refresh });
    } catch (error) {
      if (failed) throw error;
      failed = true;
      refresh();
    }
  }

  async function navigate(id, params) {
    const next = registry.get(id);
    if (!next) return;
    const ticket = ++generation;
    selected = next;
    failed = false;
    loading = true;
    feature = undefined;
    localized = undefined;
    data = undefined;
    refresh();
    try {
      const { default: module } = await next.module();
      if (generation !== ticket) return;
      const loaded = await module.load?.(params);
      if (generation !== ticket) return;
      data = loaded;
      module.enter?.(data);
      feature = module;
    } catch { if (generation === ticket) failed = true; }
    if (generation === ticket) { loading = false; refresh(); }
  }
  return { navigate, refresh };
}
