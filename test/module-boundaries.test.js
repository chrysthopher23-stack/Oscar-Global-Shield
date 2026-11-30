import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const sourceFiles = async folder => (await readdir(path.join(root, folder), { recursive: true }))
  .filter(name => name.endsWith('.js')).map(name => path.posix.join(folder, name.replaceAll(path.sep, '/')));

test('local module imports resolve, have no static cycles and respect browser/server boundaries', async () => {
  const files = (await Promise.all(['public', 'src', 'shared'].map(sourceFiles))).flat();
  const graph = new Map(files.map(file => [file, []]));
  for (const file of files) {
    const source = await readFile(path.join(root, file), 'utf8');
    const imports = [...source.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*)['"](\.[^'"]+)['"]/gu)];
    for (const match of imports) {
      const target = path.posix.normalize(path.posix.join(path.posix.dirname(file), match[1]));
      assert.ok(graph.has(target), file + ' → ' + target);
      if (file.startsWith('shared/')) assert.ok(target.startsWith('shared/'), file + ' → ' + target);
      if (file.startsWith('public/')) assert.ok(!target.startsWith('src/'), file + ' → ' + target);
      if (file.startsWith('src/')) assert.ok(!target.startsWith('public/'), file + ' → ' + target);
      if (!match[0].includes('(')) graph.get(file).push(target);
    }
  }
  const visited = new Set();
  function visit(file, chain) {
    assert.ok(!chain.includes(file), 'Circular import: ' + [...chain, file].join(' → '));
    if (visited.has(file)) return;
    for (const dependency of graph.get(file)) visit(dependency, [...chain, file]);
    visited.add(file);
  }
  for (const file of files) visit(file, []);
});
