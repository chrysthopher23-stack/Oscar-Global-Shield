import { safeWebUrl } from './safety.js';

const endpoint = 'https://api.getsolari.com/sessions';

export function allowSourceNavigation(request, target, frame) {
  const address = safeWebUrl(request.url());
  return address?.protocol === 'https:' && address.origin === target.origin && !new URL(request.url()).search &&
    request.method() === 'GET' && request.isNavigationRequest() && request.frame() === frame;
}

const connectBrowser = async options => (await import('puppeteer')).default.connect(options);

export async function readPublicSource(url, signal, token, request, connect = connectBrowser) {
  const target = safeWebUrl(url);
  if (!target || target.protocol !== 'https:') throw new Error('Only public HTTPS pages are supported');
  const headers = { authorization: `Bearer ${token}` };
  const bounded = AbortSignal.any([signal, AbortSignal.timeout(16_000)]);
  const { data } = await request(endpoint, { signal: bounded, headers,
    body: { stealth: false, captcha: false, recording: false, timeoutSeconds: 60 } });
  const sessionId = typeof data?.sessionId === 'string' ? data.sessionId.trim() : '';
  let browser;
  try {
    if (!sessionId || typeof data.cdpEndpoint !== 'string') throw new Error('Invalid Solari session');
    const cdp = new URL(data.cdpEndpoint);
    if (cdp.protocol !== 'wss:' || cdp.host !== 'api.getsolari.com' || !cdp.pathname.startsWith('/cdp/')) throw new Error('Invalid Solari connection');
    browser = await connect({ browserWSEndpoint: cdp.href, protocolTimeout: 6_000 });
    bounded.throwIfAborted();
    const page = await browser.newPage();
    await page.setJavaScriptEnabled(false);
    await page.setBypassServiceWorker(true);
    await page.setRequestInterception(true);
    page.on('request', navigation => {
      const operation = allowSourceNavigation(navigation, target, page.mainFrame()) ? navigation.continue() : navigation.abort();
      void operation.catch(() => {});
    });
    const response = await page.goto(target.href, { waitUntil: 'domcontentloaded', timeout: 8_000, signal: bounded });
    if (!response?.ok()) throw new Error('Public source unavailable');
    const final = safeWebUrl(page.url());
    if (final?.origin !== target.origin) throw new Error('Unexpected source redirect');
    const content = await page.evaluate(() => document.body?.innerText?.slice(0, 32_000) ?? '');
    bounded.throwIfAborted();
    return { rows: [{ requested_url: target.href, url: final.href, content }], usage: { results: content ? 1 : 0 } };
  } finally {
    try { await browser?.disconnect(); }
    finally {
      if (sessionId) {
        await request(`${endpoint}/${encodeURIComponent(sessionId)}`, { method: 'DELETE', headers, signal: AbortSignal.timeout(4_000) }).catch(() => {});
      }
    }
  }
}
