import { decodeSafeBrowsing } from './safe-browsing-wire.js';

const timeout = 5_000;
const day = 86_400_000;
const bootstrapUrl = 'https://data.iana.org/rdap/dns.json';

export function createThreatIntelligence(env, request) {
  const webRisk = env.WEB_RISK_API_KEY?.trim();
  const safeBrowsing = env.SAFE_BROWSING_API_KEY?.trim();
  const threatName = webRisk ? 'Google Web Risk' : 'Google Safe Browsing';
  const threatReference = webRisk ? 'https://cloud.google.com/web-risk' : 'https://safebrowsing.google.com/';
  let bootstrap;
  let fetchedAt = 0;
  const freshThreats = new Map();

  async function rdap(host, signal) {
    const parts = host.split('.');
    if (!bootstrap || Date.now() - fetchedAt > day) {
      const { data } = await request(bootstrapUrl, { signal, timeout });
      bootstrap = data.services;
      fetchedAt = Date.now();
    }
    const service = bootstrap.find(([suffixes]) => suffixes.includes(parts.at(-1)));
    const endpoint = service?.[1].find(value => value.startsWith('https://'));
    const url = endpoint ? new URL(endpoint) : null;
    if (!url || url.username || url.password || url.port || url.search || url.hash) return null;
    const min = Math.max(0, parts.length - 4);
    for (let index = min; index <= parts.length - 2; index++) {
      const domain = parts.slice(index).join('.');
      const reference = `${url.href.replace(/\/$/u, '')}/domain/${domain}`;
      try {
        const { data, url: resolved } = await request(reference, { signal, timeout, rdapDomain: domain });
        const date = data?.events?.find(event => event.eventAction === 'registration')?.eventDate;
        const time = Date.parse(date);
        if (data?.objectClassName !== 'domain' || data.ldhName?.toLowerCase() !== domain ||
            !Number.isFinite(time) || time > Date.now()) continue;
        return { domain, reference: resolved || reference, registeredAt: new Date(time).toISOString().slice(0, 10), ageDays: Math.floor((Date.now() - time) / day) };
      } catch (error) {
        if (error.status !== 404) throw error;
      }
    }
    return null;
  }

  async function threat(address, signal) {
    const cached = freshThreats.get(address);
    if (cached?.expires > Date.now()) return { ...cached, cacheHit: true };
    const endpoint = new URL(webRisk ? 'https://webrisk.googleapis.com/v1/uris:search' :
      'https://safebrowsing.googleapis.com/v5/urls:search');
    endpoint.searchParams.set('key', webRisk || safeBrowsing);
    endpoint.searchParams.set(webRisk ? 'uri' : 'urls', address);
    if (webRisk) for (const type of ['MALWARE', 'SOCIAL_ENGINEERING', 'UNWANTED_SOFTWARE']) endpoint.searchParams.append('threatTypes', type);
    const { data } = await request(endpoint, { signal, timeout, ...(webRisk ? {} : { decodeProtobuf: decodeSafeBrowsing }) });
    const types = webRisk ? data?.threat?.threatTypes : data?.threats?.flatMap(entry => entry.threatTypes ?? []);
    const listed = Array.isArray(types) && types.length > 0;
    const now = Date.now();
    const duration = /^(\d+(?:\.\d+)?)s$/u.exec(data?.cacheDuration ?? '')?.[1];
    const expiry = webRisk ? (listed ? Date.parse(data?.threat?.expireTime) : now + 60_000) :
      (duration === undefined ? NaN : now + Number(duration) * 1_000);
    if (!Number.isFinite(expiry)) throw new Error('Threat lookup did not provide a valid expiration');
    const expires = Math.min(now + day, expiry);
    const result = { listed, expires, types: (types ?? []).filter(type => /^[A-Z_]{3,45}$/u.test(type)), name: threatName, reference: threatReference };
    if (expires > now) {
      freshThreats.set(address, result);
      if (freshThreats.size > 500) freshThreats.delete(freshThreats.keys().next().value);
    }
    return result;
  }

  return { rdap, threat: webRisk || safeBrowsing ? threat : null, threatName };
}

export function createSharedCache(env, request) {
  let url;
  try { url = new URL(env.UPSTASH_REDIS_REST_URL); } catch { /* optional */ }
  const token = env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (url?.protocol !== 'https:' || !url.hostname.endsWith('.upstash.io') || url.username || url.password ||
      url.pathname !== '/' || url.hash || url.search || url.port || !token) return null;
  const send = async (body, signal) => (await request(url, { signal, body,
    headers: { authorization: `Bearer ${token}` }, timeout: 1_200 })).data?.result;
  return {
    async get(key, signal) {
      const value = await send(['GET', key], signal);
      return typeof value === 'string' ? JSON.parse(value) : null;
    },
    async set(key, value, seconds, signal) {
      await send(['SET', key, JSON.stringify(value), 'EX', seconds], signal);
    },
  };
}
