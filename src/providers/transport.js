export class ProviderError extends Error {
  constructor(status) { super('Provider request failed'); this.status = status; }
}

export async function request(url, { signal, timeout = 12_000, headers, body, method = body ? 'POST' : 'GET', rdapDomain, decodeProtobuf }) {
  const options = {
    method, redirect: rdapDomain ? 'manual' : 'error',
    headers: { accept: 'application/json', ...headers, ...(body ? { 'content-type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.any([signal, AbortSignal.timeout(timeout)]),
  };
  let response = await fetch(url, options);
  if (rdapDomain && [301, 302, 303, 307, 308].includes(response.status)) {
    const from = new URL(url);
    const location = response.headers.get('location');
    await response.body?.cancel();
    const target = location && new URL(location, from);
    if (!target || target.origin !== from.origin || target.username || target.password || target.search || target.hash ||
        !target.pathname.endsWith(`/domain/${rdapDomain}`)) throw new ProviderError(502);
    response = await fetch(target, { ...options, redirect: 'error' });
  }
  if (!response.ok) throw new ProviderError(response.status);
  if (response.status === 204) return { data: null, headers: response.headers };
  const reader = response.body.getReader();
  const chunks = [];
  let bytes = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    bytes += value.length;
    if (bytes > 1_048_576) { await reader.cancel(); throw new ProviderError(502); }
    chunks.push(value);
  }
  const data = Buffer.concat(chunks);
  const protobuf = /^(?:application\/(?:x-)?protobuf)(?:;|$)/iu.test(response.headers.get('content-type') ?? '');
  return { data: protobuf && decodeProtobuf ? decodeProtobuf(data) : JSON.parse(data.toString('utf8')),
    headers: response.headers, url: response.url };
}


export function asNumber(value) {
  return value !== null && value !== undefined && value !== '' && Number.isFinite(Number(value)) ? Number(value) : null;
}
