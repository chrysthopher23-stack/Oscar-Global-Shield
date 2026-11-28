import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { cancelRun, safeSnapshot, startRun, translateFindings, validate } from './investigation.js';
import { createProviders } from './providers.js';
import { exportReport, reportTypes } from './reports.js';
import { createHistory } from './history.js';
import { extractDocuments, validBinaryDocuments } from './documents.js';
import { attachmentLimit, imageByteLimit } from '../public/intake.js';

const port = Number(process.env.PORT || 8765);
const host = process.env.HOST || '127.0.0.1';
const configuredOrigin = process.env.APP_ORIGIN ? new URL(process.env.APP_ORIGIN) : null;
const allowedHosts = new Set([`127.0.0.1:${port}`, `localhost:${port}`, `[::1]:${port}`, configuredOrigin?.host]);
const assets = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']], ['/style.css', ['style.css', 'text/css; charset=utf-8']],
  ['/app.js', ['app.js', 'application/javascript; charset=utf-8']], ['/i18n.js', ['i18n.js', 'application/javascript; charset=utf-8']],
  ['/intake.js', ['intake.js', 'application/javascript; charset=utf-8']],
  ['/recommendations.js', ['recommendations.js', 'application/javascript; charset=utf-8']],
  ['/soteria.webp', ['soteria.webp', 'image/webp']],
]);
for (const icon of ['shield-check', 'house', 'clock-counter-clockwise', 'stack', 'question', 'sliders-horizontal',
  'chart-bar', 'globe', 'envelope-simple', 'link', 'buildings', 'paperclip', 'arrow-right', 'check-circle', 'stop', 'pulse', 'sun', 'moon',
  'warning', 'tree-structure', 'lightning', 'file-text', 'lock-key', 'x']) {
  assets.set(`/icons/${icon}.svg`, [`../node_modules/@phosphor-icons/core/assets/regular/${icon}.svg`, 'image/svg+xml']);
}
for (const weight of [400, 600, 800]) {
  assets.set(`/fonts/inter-${weight}.woff2`, [`../node_modules/@fontsource/inter/files/inter-latin-${weight}-normal.woff2`, 'font/woff2']);
}
const providers = createProviders();
const cases = new Map();
const sessions = new Map();
const lifetime = 7_200_000;
const historyDays = Number(process.env.HISTORY_DAYS ?? 30);
if (!Number.isSafeInteger(historyDays) || historyDays < 1 || historyDays > 365) throw new Error('HISTORY_DAYS must be between 1 and 365');
const historyLifetime = historyDays * 86_400_000;
const history = createHistory(process.env.HISTORY_PATH || '.data/oscar-history.sqlite');
let nextHistoryCleanup = 0;
let activePdfExports = 0;
const parsingDocuments = new Set();

function send(response, status, data) {
  response.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  response.end(JSON.stringify(data));
}

const sessionCookie = request => request.headers.cookie?.match(/(?:^|;\s*)oscar-history=([0-9a-f-]{36})(?:;|$)/)?.[1];

function getSession(request, response) {
  const cookie = sessionCookie(request);
  const id = sessions.has(cookie) || history.has(cookie) ? cookie : randomUUID();
  if (!sessions.has(id)) sessions.set(id, { createdAt: Date.now(), starts: [] });
  const secure = configuredOrigin?.protocol === 'https:' ? '; Secure' : '';
  response.setHeader('Set-Cookie', `oscar-history=${id}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${historyLifetime / 1000}${secure}`);
  return id;
}

async function jsonBody(request, limit = 65_536) {
  if (!/^application\/json(?:;|$)/i.test(request.headers['content-type'] || '')) return null;
  const chunks = [];
  let size = 0;
  let exceeded = false;
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > limit) { exceeded = true; break; }
    chunks.push(chunk);
  }
  if (exceeded) { request.resume(); return null; }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { return null; }
}

const server = createServer(async (request, response) => {
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('Referrer-Policy', 'no-referrer');
  response.setHeader('X-Frame-Options', 'DENY');
  response.setHeader('Content-Security-Policy', "default-src 'self'; style-src 'self'; script-src 'self'; img-src 'self' blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
  try {
    if (!allowedHosts.has(request.headers.host)) return send(response, 403, { error: 'origin' });
    const origin = configuredOrigin?.origin || `http://${request.headers.host}`;
    if ((request.headers.origin && request.headers.origin !== origin) || request.headers['sec-fetch-site'] === 'cross-site' && request.url?.startsWith('/api/')) {
      return send(response, 403, { error: 'origin' });
    }
    const { pathname, searchParams } = new URL(request.url, origin);
    const now = Date.now();
    for (const [id, run] of cases) if (now - run.createdAt > lifetime) cases.delete(id);
    for (const [id, session] of sessions) if (now - session.createdAt > lifetime) sessions.delete(id);
    if (now >= nextHistoryCleanup) {
      history.prune(now - historyLifetime);
      nextHistoryCleanup = now + 3_600_000;
    }
    if (request.method === 'GET' && assets.has(pathname)) {
      const [file, type] = assets.get(pathname);
      const data = await readFile(new URL(`../public/${file}`, import.meta.url));
      response.writeHead(200, { 'content-type': type, 'cache-control': 'no-cache' });
      return response.end(data);
    }
    if (request.method === 'GET' && pathname === '/health') return send(response, 200, { status: 'ok' });
    if (!pathname.startsWith('/api/')) return send(response, 404, { error: 'notFound' });
    if (sessions.size >= 1_000 && !sessions.has(sessionCookie(request))) {
      return send(response, 429, { error: 'capacity' });
    }
    const owner = getSession(request, response);
    if (request.method === 'GET' && pathname === '/api/status') return send(response, 200, providers.configuration);
    if (request.method === 'GET' && pathname === '/api/cases') {
      const reports = new Map(history.list(owner).map(row => [row.id, row]));
      for (const { id, owner: caseOwner, status, kind, createdAt, coverage } of cases.values()) {
        if (caseOwner === owner) reports.set(id, { id, status, kind, createdAt, coverage });
      }
      return send(response, 200, [...reports.values()].sort((left, right) => right.createdAt - left.createdAt));
    }
    if (request.method === 'POST' && pathname === '/api/cases') {
      const session = sessions.get(owner);
      const active = [...cases.values()].filter(run => run.status === 'running');
      session.starts = session.starts.filter(timestamp => now - timestamp < 60_000);
      if (active.some(run => run.owner === owner) || active.length >= 8 || session.starts.length >= 4 || cases.size >= 400) {
        return send(response, 429, { error: 'capacity' });
      }
      const payload = await jsonBody(request, Math.ceil(imageByteLimit / 3) * 4 * attachmentLimit + 65_536);
      if (!payload || typeof payload.content !== 'string' || !Array.isArray(payload.documents ?? []) || !Array.isArray(payload.images ?? [])) {
        return send(response, 400, { error: 'invalid' });
      }
      const files = payload.files ?? [];
      const otherAttachments = (payload.documents?.length ?? 0) + (payload.images?.length ?? 0);
      if (!validBinaryDocuments(files, otherAttachments)) return send(response, 400, { error: 'invalid' });
      if (files.length) {
        if (parsingDocuments.size >= 2 || parsingDocuments.has(owner)) return send(response, 429, { error: 'capacity' });
        parsingDocuments.add(owner);
        try { payload.documents = [...(payload.documents ?? []), ...await extractDocuments(files)]; }
        catch { return send(response, 422, { error: 'documentUnreadable' }); }
        finally { parsingDocuments.delete(owner); }
      }
      const input = validate(payload);
      if (!input) return send(response, 400, { error: 'invalid' });
      if (input.images.length && !providers.gemini) return send(response, 422, { error: 'imageUnavailable' });
      // Recheck after reading the request body so concurrent starts cannot bypass the cap.
      const busy = [...cases.values()].filter(run => run.status === 'running');
      if (busy.some(run => run.owner === owner) || busy.length >= 8 || session.starts.length >= 4 || cases.size >= 400) {
        return send(response, 429, { error: 'capacity' });
      }
      session.starts.push(now);
      const run = startRun(owner, input, providers, completed => history.save(completed));
      cases.set(run.id, run);
      return send(response, 202, safeSnapshot(run));
    }
    const match = pathname.match(/^\/api\/cases\/([\da-f-]{36})(\/translation|\/export\/(md|pdf|docx))?$/);
    const run = match ? cases.get(match[1]) ?? history.get(owner, match[1]) : undefined;
    if (run?.owner !== owner) return send(response, 404, { error: 'notFound' });
    const format = match[3];
    if (format && request.method === 'GET') {
      if (run.status === 'running') return send(response, 409, { error: 'invalid' });
      const isPdf = format === 'pdf';
      if (isPdf && activePdfExports >= 2) return send(response, 429, { error: 'capacity' });
      if (isPdf) activePdfExports++;
      try {
        const data = await exportReport(run, format, searchParams.get('locale'));
        response.writeHead(200, {
          'content-type': reportTypes[format], 'cache-control': 'no-store',
          'content-disposition': `attachment; filename="soteria-${run.id}.${format}"`,
        });
        return response.end(data);
      } finally {
        if (isPdf) activePdfExports--;
      }
    }
    if (match[2] === '/translation' && request.method === 'POST') {
      const content = await jsonBody(request);
      const findings = await translateFindings(run, content?.locale, providers.gemini);
      if (findings === null) return send(response, 422, { error: 'invalid' });
      history.save(run);
      return send(response, 200, safeSnapshot(run));
    }
    if (match[2]) return send(response, 405, { error: 'method' });
    if (request.method === 'GET') return send(response, 200, safeSnapshot(run));
    if (request.method === 'DELETE') { cancelRun(run); history.save(run); return send(response, 200, safeSnapshot(run)); }
    return send(response, 405, { error: 'method' });
  } catch {
    return send(response, 500, { error: 'server' });
  }
});

server.requestTimeout = 15_000;
server.listen(port, host, () => console.log(`Oscar Global Shield · http://${host}:${port}`));
