import { safeWebUrl } from './safety.js';

export function addEvent(run, event, provider = null, usage, call) {
  if (run.status === 'cancelled' && event !== 'cancelled') return;
  run.events.push({ at: new Date().toISOString(), event, provider, ...(usage ? { usage } : {}), ...(call ? { call } : {}) });
}

export function recordCall(run, context = {}) {
  let id;
  return (event, provider, usage, result) => {
    if (event === 'quota') return addEvent(run, event, provider, usage, context);
    if (event === 'request') id = run.events.length + 1;
    const call = event === 'request' ? { id, ...context } : id ? { id, ...result } : undefined;
    addEvent(run, event, provider, usage, call);
  };
}

export async function withProvider(run, name, signal, task, onResult, requestInfo, context) {
  signal.throwIfAborted();
  const record = recordCall(run, context);
  record('request', name, requestInfo);
  try {
    const result = await task();
    signal.throwIfAborted();
    onResult?.(result);
    const urls = (result.rows ?? result.records ?? []).slice(0, 10).map(row => safeWebUrl(row?.url)?.href).filter(Boolean);
    record('response', name, result.usage, urls.length ? { urls: [...new Set(urls)] } : undefined);
    return true;
  } catch (error) {
    signal.throwIfAborted();
    record('failed', name, { status: error.status ?? null });
    return false;
  }
}
