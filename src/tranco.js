import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const origin = 'https://tranco-list.eu';
const snapshotPath = fileURLToPath(new URL('../.data/tranco-top1000.json', import.meta.url));
const refreshInterval = 30 * 86_400_000;
const limit = 1_000;
const listId = /^[a-z\d]{3,20}$/iu;
const domain = /^(?=.{1,253}$)(?:[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?\.)+[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?$/u;

function validSnapshot(value) {
  return value && typeof value.id === 'string' && listId.test(value.id) && Number.isSafeInteger(value.refreshedAt) &&
    value.refreshedAt > 0 && value.refreshedAt <= Date.now() && Array.isArray(value.domains) && value.domains.length === limit &&
    value.domains.every(host => typeof host === 'string' && domain.test(host)) && new Set(value.domains).size === limit;
}

export async function createTrancoStore() {
  let snapshot;
  let ranks = new Map();
  let pending;
  function install(data) {
    if (!validSnapshot(data)) throw new Error('Invalid Tranco snapshot');
    snapshot = data;
    ranks = new Map(data.domains.map((host, index) => [host, index + 1]));
  }
  try { install(JSON.parse(await readFile(snapshotPath, 'utf8'))); }
  catch { /* No usable snapshot yet. */ }

  async function update() {
    const request = async path => {
      const response = await fetch(origin + path, { redirect: 'error', signal: AbortSignal.timeout(12_000) });
      if (!response.ok) throw new Error(`Tranco returned HTTP ${response.status}`);
      return response;
    };
    const latest = await (await request('/api/lists/date/latest')).json();
    if (latest?.available !== true || typeof latest.list_id !== 'string' || !listId.test(latest.list_id)) {
      throw new Error('Tranco list unavailable');
    }
    const csv = await (await request(`/download/${latest.list_id}/${limit}`)).text();
    const domains = csv.trim().split(/\r?\n/u).map((row, index) => {
      const [rank, host, rest] = row.split(',');
      if (rank !== String(index + 1) || !host || rest !== undefined) throw new Error('Invalid Tranco ranking');
      return host;
    });
    const data = { id: latest.list_id, refreshedAt: Date.now(), domains };
    if (!validSnapshot(data)) throw new Error('Invalid Tranco snapshot');
    await mkdir(dirname(snapshotPath), { recursive: true });
    const temp = `${snapshotPath}.${randomUUID()}.tmp`;
    try {
      await writeFile(temp, JSON.stringify(data), { flag: 'wx' });
      await rename(temp, snapshotPath);
    } finally {
      await rm(temp, { force: true });
    }
    install(data);
    return { id: data.id, count: domains.length };
  }

  return {
    refresh({ force = false } = {}) {
      if (pending) return pending;
      if (!force && snapshot && Date.now() - snapshot.refreshedAt < refreshInterval) return Promise.resolve(null);
      pending = update().finally(() => { pending = undefined; });
      return pending;
    },
    rank(hostname) {
      const rank = ranks.get(hostname) ?? ranks.get(hostname.replace(/^www\./u, ''));
      return rank ? { rank, listId: snapshot.id, refreshedAt: snapshot.refreshedAt } : null;
    },
  };
}
