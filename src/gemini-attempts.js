import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const defaultPath = fileURLToPath(new URL('../.data/gemini-attempts.sqlite', import.meta.url));

export function openGeminiAttempts(path = defaultPath) {
  mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(path);
  db.exec(`
    PRAGMA busy_timeout = 3000;
    CREATE TABLE IF NOT EXISTS attempts (at INTEGER NOT NULL, model TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS attempts_at ON attempts(at);
  `);
  const prune = db.prepare('DELETE FROM attempts WHERE at <= ?');
  const recent = db.prepare('SELECT at, model FROM attempts ORDER BY at');
  const insert = db.prepare('INSERT INTO attempts(at, model) VALUES (?, ?)');
  return {
    reserve(model, nextAttemptAt) {
      // Keep checking and reserving atomic across both server ports and local CLI runs.
      db.exec('BEGIN IMMEDIATE');
      try {
        const now = Date.now();
        prune.run(now - 60_000);
        const unlock = nextAttemptAt(recent.all(), model, now);
        if (unlock <= now) insert.run(now, model);
        db.exec('COMMIT');
        return unlock <= now ? null : unlock;
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
    close() { db.close(); },
  };
}
