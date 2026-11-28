import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { Document, Packer, Paragraph } from 'docx';
import { extractDocuments, validBinaryDocuments } from '../src/documents.js';
import { lookupCompany, registryQuery } from '../src/fileclerk.js';
import { createHistory } from '../src/history.js';
import { startRun, validate } from '../src/investigation.js';
import { createProviders } from '../src/providers.js';
import { allowSourceNavigation, readPublicSource } from '../src/solari.js';

function samplePdf() {
  const content = 'BT /F1 14 Tf 20 120 Td (Independent public evidence) Tj ET';
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 200] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
  ];
  let file = '%PDF-1.4\n';
  const offsets = objects.map((object, index) => {
    const offset = file.length;
    file += `${index + 1} 0 obj\n${object}\nendobj\n`;
    return `${String(offset).padStart(10, '0')} 00000 n \n`;
  });
  const xref = file.length;
  file += `xref\n0 6\n0000000000 65535 f \n${offsets.join('')}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(file);
}

test('imports PDF and Word text together and rejects malformed attachments', async () => {
  const word = await Packer.toBuffer(new Document({ sections: [{ children: [new Paragraph('Fontes públicas e verificação')] }] }));
  const files = [{ type: 'pdf', data: samplePdf().toString('base64') }, { type: 'docx', data: word.toString('base64') }];
  assert.equal(validBinaryDocuments(files, 2), true);
  assert.equal(validBinaryDocuments(files, 3), false);
  assert.equal(validBinaryDocuments([{ ...files[0], type: 'exe' }], 0), false);
  assert.deepEqual(await extractDocuments(files), ['Independent public evidence', 'Fontes públicas e verificação']);
  await assert.rejects(extractDocuments([{ type: 'docx', data: files[0].data }]), /Unreadable document/);
});

test('a completed case survives reopening the database and remains scoped to its session', async t => {
  const directory = await mkdtemp(join(tmpdir(), 'oscar-history-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const path = join(directory, 'cases.sqlite');
  const history = createHistory(path);
  const input = validate({ content: 'Offer today only', kind: 'message', locale: 'en', external: false });
  let saved;
  try {
    saved = await new Promise(resolve => {
      startRun('owner', input, {}, run => { history.save(run); resolve(run); });
    });
    assert.equal(saved.status, 'completed');
  } finally { history.close(); }
  const reopened = createHistory(path);
  try {
    assert.equal(reopened.get('other', saved.id), undefined);
    assert.deepEqual(reopened.list('other'), []);
    assert.equal(reopened.get('owner', saved.id).status, 'completed');
    assert.equal(reopened.list('owner')[0].id, saved.id);
    reopened.prune(saved.createdAt + 1);
    assert.equal(reopened.has('owner'), false);
  } finally { reopened.close(); }
});

test('the UK registry lookup accepts a number with no search subject and rejects ambiguous names', async () => {
  const input = validate({ content: '00445790', kind: 'message', locale: 'en', market: 'GB', external: true });
  const url = 'https://find-and-update.company-information.service.gov.uk/company/00445790';
  const run = await new Promise(resolve => startRun('owner', input, { fileclerk: async query => {
    assert.equal(query, '00445790');
    return { records: [{ name: 'TESCO PLC', number: query, status: 'active', url }] };
  } }, resolve));
  assert.equal(run.coverage, 'lookupComplete');
  assert.equal(run.sources[0].url, url);
  assert.equal(run.registryRecords[0].sourceId, run.sources[0].id);
  assert.equal(registryQuery('US', 'Tesco PLC', input.content), '');
  const exact = { company_name: 'Duplicate Ltd', company_number: '12345678', match: 'exact' };
  const result = await lookupCompany('Duplicate Ltd', new AbortController().signal, async target => {
    assert.equal(new URL(target).pathname, '/api/v1/companies/search');
    return { data: { items: [exact, { ...exact, company_number: '12345679' }] } };
  });
  assert.deepEqual(result.records, []);
});

test('Solari restricts requests to read-only same-origin navigation and closes a failed session', async () => {
  const source = new URL('https://example.gov.uk/notice');
  const frame = {};
  const navigation = (url, method = 'GET', main = true) => ({ url: () => url, method: () => method,
    frame: () => main ? frame : {}, isNavigationRequest: () => true });
  assert.equal(allowSourceNavigation(navigation(source.href), source, frame), true);
  assert.equal(allowSourceNavigation(navigation('https://elsewhere.gov.uk/'), source, frame), false);
  assert.equal(allowSourceNavigation(navigation(`${source.href}?id=tracking`), source, frame), false);
  assert.equal(allowSourceNavigation(navigation(source.href, 'POST'), source, frame), false);
  assert.equal(allowSourceNavigation(navigation(source.href, 'GET', false), source, frame), false);
  const requests = [];
  let disconnected = false;
  await assert.rejects(readPublicSource(source.href, new AbortController().signal, 'test-solar-key', async (url, options) => {
    requests.push([url, options.method, options.body]);
    return { data: { id: 'test-session', cdpEndpoint: 'wss://api.getsolari.com/cdp/test' } };
  }, async () => ({ disconnect: () => { disconnected = true; }, newPage: async () => ({
    setJavaScriptEnabled: enabled => assert.equal(enabled, false), setBypassServiceWorker() {}, setRequestInterception() {}, on() {},
    goto: async () => { throw new Error('Navigation failed'); },
  }) })), /Navigation failed/);
  assert.deepEqual(requests[0][2], { stealth: false, captcha: false, recording: false, timeoutSeconds: 60 });
  assert.deepEqual(requests[1].slice(0, 2), ['https://api.getsolari.com/sessions/test-session', 'DELETE']);
  assert.equal(disconnected, true);
});

test('Treg is optional and enforces a free route on every request', async t => {
  const fetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = fetch; });
  globalThis.fetch = async (url, options) => {
    assert.equal(url, 'https://treg.to/call/treg.web.search');
    assert.equal(options.headers['x-treg-route-max-cost'], '0');
    assert.equal(options.headers['x-treg-route-waterfall'], '0');
    return Response.json({ output: { results: [{ title: 'Public source', url: 'https://example.gov.uk/' }] } },
      { headers: { 'x-treg-cost-micro': '0' } });
  };
  assert.equal(createProviders({}).treg, null);
  const result = await createProviders({ TREG_API_TOKEN: 'test-token' }).treg('Official public record', new AbortController().signal);
  assert.equal(result.usage.costUsd, 0);
  assert.equal(result.rows.length, 1);
});
