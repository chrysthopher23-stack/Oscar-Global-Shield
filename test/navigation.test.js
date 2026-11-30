import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { test } from 'node:test';
import puppeteer from 'puppeteer';
import { languageNames, textDirection } from '../shared/languages.js';
import { dictionaries } from '../shared/i18n.js';
import { menus } from '../public/menus/registry.js';
import { safeSnapshot } from '../src/report-contract.js';

test('an unversioned report preserves citations without exposing new runtime properties', () => {
  const report = safeSnapshot({ id: 'legacy', sources: [{ id: 'S1', url: 'https://example.org', rawResponse: 'private' }],
    findings: [{ claim: 'Public office hours', citations: ['S1'] }], privatePrompt: 'private' });
  assert.equal(report.reportVersion, 1);
  assert.deepEqual(report.sources, [{ id: 'S1', url: 'https://example.org' }]);
  assert.equal(report.findings[0].citations[0], 'S1');
  assert.ok(!Object.hasOwn(report, 'privatePrompt'));
});

test('every menu has a unique route and a translated label in every supported locale', () => {
  assert.deepEqual(Object.keys(languageNames).sort(), Object.keys(dictionaries).sort());
  assert.equal(new Set(menus.map(menu => menu.id)).size, menus.length);
  for (const menu of menus) for (const locale of Object.keys(languageNames)) {
    assert.equal(typeof menu.module, 'function');
    assert.ok(dictionaries[locale][menu.label], locale + '/' + menu.id);
  }
});

test('real navigation, saved results and report tabs in every locale and both themes', { timeout: 100_000 }, async t => {
  const server = spawn(process.execPath, ['src/server.js'], {
    env: { ...process.env, PORT: '0', HOST: '127.0.0.1', APP_ORIGIN: '', HISTORY_PATH: ':memory:', TRANCO_AUTO_REFRESH: '0', GEMINI_API_KEY: '' },
    windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'],
  });
  const closed = once(server, 'close');
  t.after(async () => { server.kill(); await closed; });
  const address = await Promise.race([
    once(server.stdout, 'data').then(([line]) => /http:\/\/127\.0\.0\.1:\d+/u.exec(String(line))?.[0]),
    closed.then(() => { throw new Error('Test server exited before listening'); }),
  ]);
  assert.ok(address);
  const browser = await puppeteer.launch();
  t.after(() => browser.close());
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => { errors.push(error.message); });
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.setDefaultTimeout(5000);
  await page.goto(address);
  const waitVisible = selector => page.waitForSelector(selector, { visible: true });
  const click = selector => page.$eval(selector, el => el.click());
  await waitVisible('#content');
  await page.type('#content', 'Send your verification code immediately or your account will be blocked.');
  await click('#start');
  await waitVisible('#report-button');
  await click('#report-button');
  await page.waitForFunction(() => document.querySelectorAll('[data-report-tab]').length === 4);
  for (const [index, locale] of Object.keys(languageNames).entries()) {
    await page.setViewport({ width: index % 2 ? 390 : 1360, height: 800 });
    await page.select('#language', locale);
    assert.equal(await page.$eval('html', el => el.dir), textDirection(locale));
    for (const theme of ['light', 'dark']) {
      await click('[data-theme-choice="' + theme + '"]');
      assert.equal(await page.$eval('html', el => el.dataset.theme), theme);
      for (const { id, label } of menus) {
        const button = '[data-view="' + id + '"]';
        await click(button);
        await page.waitForSelector(button + '[aria-current="page"]');
        if (id === 'investigate') await waitVisible('#report-tabs');
        else {
          await waitVisible('#secondary-content[aria-busy="false"] > :first-child');
          assert.equal(await page.$('#secondary-content > .error'), null);
          assert.equal(await page.$eval('#secondary-title', el => el.textContent), dictionaries[locale][label]);
        }
      }
      await click('[data-view="history"]');
      await waitVisible('#secondary-content li button');
      await click('#secondary-content li button');
      await waitVisible('#report-tabs');
      for (const key of ['findings', 'signals', 'relationships', 'contradictions']) {
        const selector = '[data-report-tab="' + key + '"]';
        await click(selector);
        assert.equal(await page.$eval(selector, el => el.getAttribute('aria-pressed')), 'true');
        assert.ok(await page.$eval('#report-body', el => el.textContent.trim().length > 0));
      }
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1), false, locale + '/' + theme);
    }
  }
  assert.deepEqual(errors, []);
  // A newly registered route uses the same shell, even after another feature fails or resolves late.
  const outcome = await page.evaluate(async () => {
    const { createNavigation } = await import('/ui/navigation.js');
    document.querySelector('.navigation').replaceChildren();
    const base = { icon: 'house', label: 'help' };
    let release;
    const slow = new Promise(resolve => { release = resolve; });
    const render = ({ panel }) => { panel.textContent = 'future menu'; };
    const navigation = createNavigation([
      { ...base, id: 'failed', module: async () => { throw new Error('unavailable'); } },
      { ...base, id: 'slow', module: () => slow },
      { ...base, id: 'new', module: async () => ({ default: { render } }) },
    ]);
    await navigation.navigate('failed');
    const isolated = Boolean(document.querySelector('#secondary-content .error'));
    const old = navigation.navigate('slow');
    await navigation.navigate('new');
    release({ default: { render() { throw new Error('stale render'); } } });
    await old;
    return [isolated, document.querySelector('#secondary-content').textContent];
  });
  assert.deepEqual(outcome, [true, 'future menu']);
});
