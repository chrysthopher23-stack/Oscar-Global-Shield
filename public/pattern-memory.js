const databaseName = 'oscar-soteria-patterns';
const storeName = 'patterns';
const byteLimit = 64 * 1024 * 1024;
const ids = new Set(['pressure', 'payment', 'domain', 'newDomain', 'threat']);
const encoder = new TextEncoder();

function open() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(storeName, { keyPath: 'pattern' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function transaction(mode, operation) {
  const db = await open();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, mode);
      const request = operation(tx.objectStore(storeName));
      tx.oncomplete = () => resolve(request?.result);
      tx.onabort = () => reject(tx.error);
      tx.onerror = () => reject(tx.error);
    });
  } finally { db.close(); }
}

export async function readPatterns() {
  const rows = await transaction('readonly', store => store.getAll());
  return rows.filter(row => ids.has(row.pattern)).toSorted((a, b) => b.updatedAt - a.updatedAt).map(row => row.pattern);
}

export async function rememberPatterns(patterns) {
  const now = Date.now();
  const batch = [...new Set(patterns)].filter(id => ids.has(id)).map(pattern => ({ pattern, updatedAt: now }));
  if (!batch.length) return;
  await transaction('readwrite', store => {
    const read = store.getAll();
    read.onsuccess = () => {
      const merged = new Map(read.result.map(row => [row.pattern, row]));
      for (const row of batch) merged.set(row.pattern, row);
      if (encoder.encode(JSON.stringify([...merged.values()])).length > byteLimit) return;
      for (const row of batch) store.put(row);
    };
  });
}

export function clearPatterns() {
  return transaction('readwrite', store => store.clear());
}
