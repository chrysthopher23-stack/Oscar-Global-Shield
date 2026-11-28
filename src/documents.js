import { Worker } from 'node:worker_threads';
import { attachmentLimit, documentTypes, imageByteLimit } from '../public/intake.js';

export function validBinaryDocuments(files, otherAttachments) {
  return Array.isArray(files) && files.length + otherAttachments <= attachmentLimit && files.every(file => {
    const { type, data } = file ?? {};
    return Object.hasOwn(documentTypes, type) && typeof data === 'string' && data.length > 0 &&
      data.length <= 4 * Math.ceil(imageByteLimit / 3) && data.length % 4 === 0 &&
      /^[A-Za-z0-9+/]+={0,2}$/.test(data) && Buffer.byteLength(data, 'base64') <= imageByteLimit;
  });
}

export async function extractDocuments(files) {
  const worker = new Worker(new URL('./document-worker.js', import.meta.url), { workerData: files,
    resourceLimits: { maxOldGenerationSizeMb: 96, stackSizeMb: 4 } });
  let timeout;
  try {
    const { texts } = await new Promise((resolve, reject) => {
      timeout = setTimeout(() => reject(new Error('Document extraction timed out')), 8_000);
      worker.once('error', reject);
      worker.once('exit', () => reject(new Error('Document worker stopped')));
      worker.once('message', resolve);
    });
    if (!Array.isArray(texts) || texts.some(text => typeof text !== 'string' || !text.trim())) throw new Error('Unreadable document');
    return texts;
  } finally {
    clearTimeout(timeout);
    await worker.terminate();
  }
}
