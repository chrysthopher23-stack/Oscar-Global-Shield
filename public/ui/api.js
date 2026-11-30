export async function api(path, options) {
  const response = await fetch(path, options);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error === 'capacity' || data.error === 'invalid' ? data.error : 'server');
  return data;
}

export let providerStatus = null;
export const sessionReady = api('/api/status').then(status => { providerStatus = status; }).catch(() => {});
