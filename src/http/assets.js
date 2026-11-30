import { readFile, readdir } from 'node:fs/promises';

const types = {
  js: 'application/javascript; charset=utf-8', css: 'text/css; charset=utf-8',
  webp: 'image/webp',
};
export async function publicAssets() {
  const assets = new Map([['/', ['index.html', 'text/html; charset=utf-8']]]);
  async function register(directory, prefix, files) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      if (entry.name.startsWith('.')) continue;
      if (entry.isDirectory()) {
        await register(new URL(entry.name + '/', directory), prefix + entry.name + '/', files + entry.name + '/');
      } else if (entry.isFile()) {
        const type = types[entry.name.split('.').at(-1)];
        if (type) assets.set(prefix + entry.name, [files + entry.name, type]);
      }
    }
  }
  await register(new URL('../../public/', import.meta.url), '/', '');
  await register(new URL('../../shared/', import.meta.url), '/shared/', '../shared/');
  // Keep static URLs valid for clients that opened the previous release.
  for (const name of ['i18n', 'universal-copy', 'extended-locales', 'extended-verdicts', 'intake', 'audit', 'recommendations']) {
    const url = '/shared/' + name + '.js';
    assets.set('/' + name + '.js', [...assets.get(url), url]);
  }
  for (const icon of ['shield-check', 'house', 'clock-counter-clockwise', 'stack', 'question', 'sliders-horizontal',
    'chart-bar', 'globe', 'envelope-simple', 'link', 'buildings', 'paperclip', 'arrow-right', 'check-circle', 'stop', 'pulse', 'sun', 'moon',
    'warning', 'tree-structure', 'lightning', 'file-text', 'lock-key', 'x', 'monitor', 'download-simple', 'caret-right', 'scales', 'megaphone', 'target']) {
    assets.set(`/icons/${icon}.svg`, [`../node_modules/@phosphor-icons/core/assets/regular/${icon}.svg`, 'image/svg+xml']);
  }
  for (const weight of [400, 600, 800]) {
    assets.set(`/fonts/inter-${weight}.woff2`, [`../node_modules/@fontsource/inter/files/inter-latin-${weight}-normal.woff2`, 'font/woff2']);
  }
  return assets;
}

export async function readAsset(file) {
  const url = new URL('../../public/' + file, import.meta.url);
  if (file !== 'index.html') return readFile(url);
  const [shell, workspace] = await Promise.all([
    readFile(url, 'utf8'),
    readFile(new URL('menus/investigate.html', url), 'utf8'),
  ]);
  return shell.replace('      <!-- investigation workspace -->', () => workspace.trimEnd());
}
