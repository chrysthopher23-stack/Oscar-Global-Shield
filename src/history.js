import { createHash } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { safeSnapshot } from './report-contract.js';

const keyFor = token => createHash('sha256').update(token).digest('hex');

export function createHistory(path) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(path);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 3000;
    CREATE TABLE IF NOT EXISTS reports (
      id TEXT PRIMARY KEY, owner TEXT NOT NULL, created_at INTEGER NOT NULL,
      status TEXT NOT NULL, kind TEXT NOT NULL, coverage TEXT NOT NULL, snapshot TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS reports_owner_date ON reports(owner, created_at DESC);
    CREATE INDEX IF NOT EXISTS reports_date ON reports(created_at);
  `);
  const insert = db.prepare(`INSERT INTO reports VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET status = excluded.status, coverage = excluded.coverage,
    snapshot = json_set(excluded.snapshot, '$.translations', json_patch(json_extract(reports.snapshot, '$.translations'), json_extract(excluded.snapshot, '$.translations')))
    WHERE reports.owner = excluded.owner`);
  const find = db.prepare('SELECT snapshot FROM reports WHERE owner = ? AND id = ?');
  const owned = db.prepare('SELECT id, status, kind, coverage, created_at AS createdAt FROM reports WHERE owner = ? ORDER BY created_at DESC');
  const ownerExists = db.prepare('SELECT 1 FROM reports WHERE owner = ? LIMIT 1');
  const prune = db.prepare('DELETE FROM reports WHERE created_at < ?');
  return {
    save(run) {
      if (run.status === 'running') return;
      insert.run(run.id, keyFor(run.owner), run.createdAt, run.status, run.kind, run.coverage, JSON.stringify(safeSnapshot(run)));
    },
    list(owner) { return owned.all(keyFor(owner)); },
    get(owner, id) {
      const row = find.get(keyFor(owner), id);
      return row ? { ...JSON.parse(row.snapshot), owner, translationsInFlight: new Map() } : undefined;
    },
    has(owner) { return Boolean(owner && ownerExists.get(keyFor(owner))); },
    prune(olderThan) { prune.run(olderThan); },
    close() { db.close(); },
  };
}
