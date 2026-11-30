import { createCaseRoutes } from './http/cases.js';
import { send } from './http/json.js';
import { publicAssets, readAsset } from './http/assets.js';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { parseEnv } from 'node:util';
import { createProviders } from './providers.js';
import { createTrancoStore } from './tranco.js';
import { createHistory } from './history.js';

const port = Number(process.env.PORT || 8765);
const host = process.env.HOST || '127.0.0.1';
const configuredOrigin = process.env.APP_ORIGIN ? new URL(process.env.APP_ORIGIN) : null;
const allowedHosts = new Set([`127.0.0.1:${port}`, `localhost:${port}`, `[::1]:${port}`, configuredOrigin?.host]);
const assets = await publicAssets();
try {
  const entries = parseEnv(await readFile(new URL('../.env.integrations', import.meta.url), 'utf8'));
  for (const name of ['SAFE_BROWSING_API_KEY', 'WEB_RISK_API_KEY', 'UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN', 'KEENABLE_API_KEY']) {
    if (!process.env[name]?.trim() && entries[name]?.trim()) process.env[name] = entries[name];
  }
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}
const providers = createProviders();
const tranco = await createTrancoStore();
providers.tranco = tranco.rank;
if (process.env.TRANCO_AUTO_REFRESH !== '0') {
  const refresh = () => tranco.refresh().catch(error => console.warn('Tranco:', error.message));
  void refresh();
  setInterval(refresh, 86_400_000).unref();
}
const cases = new Map();
const sessions = new Map();
const lifetime = 7_200_000;
const historyDays = Number(process.env.HISTORY_DAYS ?? 30);
if (!Number.isSafeInteger(historyDays) || historyDays < 1 || historyDays > 365) throw new Error('HISTORY_DAYS must be between 1 and 365');
const historyLifetime = historyDays * 86_400_000;
const history = createHistory(process.env.HISTORY_PATH || '.data/oscar-history.sqlite');
let nextHistoryCleanup = 0;
const handleCases = createCaseRoutes({ cases, sessions, history, providers });

const sessionCookie = request => request.headers.cookie?.match(/(?:^|;\s*)oscar-history=([0-9a-f-]{36})(?:;|$)/)?.[1];

function getSession(request, response) {
  const cookie = sessionCookie(request);
  const id = sessions.has(cookie) || history.has(cookie) ? cookie : randomUUID();
  if (!sessions.has(id)) sessions.set(id, { createdAt: Date.now(), starts: [] });
  const secure = configuredOrigin?.protocol === 'https:' ? '; Secure' : '';
  response.setHeader('Set-Cookie', `oscar-history=${id}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${historyLifetime / 1000}${secure}`);
  return id;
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
      const [file, type, canonical] = assets.get(pathname);
      if (canonical) {
        response.writeHead(302, { location: canonical, 'cache-control': 'no-cache' });
        return response.end();
      }
      const data = await readAsset(file);
      response.writeHead(200, { 'content-type': type, 'cache-control': 'no-cache' });
      return response.end(data);
    }
    if (request.method === 'GET' && pathname === '/health') return send(response, 200, { status: 'ok' });
    if (!pathname.startsWith('/api/')) return send(response, 404, { error: 'notFound' });
    if (sessions.size >= 1_000 && !sessions.has(sessionCookie(request))) {
      return send(response, 429, { error: 'capacity' });
    }
    const owner = getSession(request, response);
    if (request.method === 'GET' && pathname === '/api/status') {
      return send(response, 200, { ...providers.configuration, RDAP: 'free', [providers.threatName]: providers.threat ? 'configured' : 'unconfigured',
        'Upstash Redis': providers.sharedCache ? 'configured' : 'unconfigured' });
    }
    return await handleCases(request, response, { pathname, searchParams }, owner, now);
  } catch {
    return send(response, 500, { error: 'server' });
  }
});

server.requestTimeout = 15_000;
server.listen(port, host, () => {
  const address = server.address();
  if (port === 0) {
    for (const name of ['127.0.0.1', 'localhost', '[::1]']) allowedHosts.add(name + ':' + address.port);
  }
  console.log('Oscar Global Shield · http://' + host + ':' + address.port);
});
