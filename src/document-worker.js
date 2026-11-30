import { parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { textLimit } from '../shared/intake.js';

const xmlLimit = 2_000_000;
const zipEntryLimit = 300;
const wordNamespaces = new Set([
  'http://schemas.openxmlformats.org/wordprocessingml/2006/main',
  'http://purl.oclc.org/ooxml/wordprocessingml/main',
]);

async function readPdf(buffer) {
  if (buffer.subarray(0, 5).toString() !== '%PDF-') throw new Error('Invalid PDF');
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const pdfAssets = new URL('../node_modules/pdfjs-dist/', import.meta.url);
  const standardFontDataUrl = fileURLToPath(new URL('standard_fonts/', pdfAssets)).replaceAll('\\', '/');
  const cMapUrl = fileURLToPath(new URL('cmaps/', pdfAssets)).replaceAll('\\', '/');
  const task = getDocument({ data: new Uint8Array(buffer), isEvalSupported: false, enableXfa: false,
    useSystemFonts: false, disableFontFace: true, useWorkerFetch: false, stopAtErrors: true, standardFontDataUrl, cMapUrl, cMapPacked: true });
  try {
    const pdf = await task.promise;
    if (pdf.numPages > 30) throw new Error('Too many PDF pages');
    let text = '';
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
      const page = await pdf.getPage(pageNumber);
      const { items } = await page.getTextContent();
      text += items.filter(item => typeof item.str === 'string').map(item => `${item.str}${item.hasEOL ? '\n' : ' '}`).join('') + '\n\n';
      if (text.trim().length > textLimit) return text.trim().slice(0, textLimit + 1);
    }
    return text.trim();
  } finally { await task.destroy(); }
}

async function readWordXml(buffer) {
  if (buffer.subarray(0, 4).toString('hex') !== '504b0304') throw new Error('Invalid Word file');
  const { fromBuffer } = (await import('yauzl')).default;
  return new Promise((resolve, reject) => fromBuffer(buffer, { lazyEntries: true, validateEntrySizes: true }, (error, zip) => {
    if (error) return reject(error);
    zip.on('error', reject);
    zip.on('end', () => reject(new Error('Word document body missing')));
    if (zip.entryCount > zipEntryLimit) { zip.close(); return reject(new Error('Too many Word entries')); }
    zip.on('entry', entry => {
      if (entry.fileName !== 'word/document.xml') { zip.readEntry(); return; }
      if (entry.uncompressedSize > xmlLimit) { zip.close(); reject(new Error('Word document too large')); return; }
      zip.openReadStream(entry, async (streamError, stream) => {
        if (streamError) { zip.close(); reject(streamError); return; }
        try {
          const parts = [];
          let size = 0;
          for await (const part of stream) {
            size += part.length;
            if (size > xmlLimit) throw new Error('Word document too large');
            parts.push(part);
          }
          resolve(Buffer.concat(parts).toString('utf8'));
        } catch (readError) { reject(readError); }
        finally { zip.close(); }
      });
    });
    zip.readEntry();
  }));
}

async function readWord(buffer) {
  const { SaxesParser } = await import('saxes');
  const xml = await readWordXml(buffer);
  const parser = new SaxesParser({ xmlns: true });
  let insideText = false;
  let text = '';
  parser.on('doctype', () => { throw new Error('Word document has a document type declaration'); });
  parser.on('opentag', tag => {
    if (!wordNamespaces.has(tag.uri)) return;
    if (tag.local === 't') insideText = true;
    if (tag.local === 'br' || tag.local === 'tab') text += tag.local === 'br' ? '\n' : '\t';
  });
  parser.on('text', value => { if (insideText) text += value; });
  parser.on('closetag', tag => {
    if (!wordNamespaces.has(tag.uri)) return;
    if (tag.local === 't') insideText = false;
    if (tag.local === 'p') text += '\n';
  });
  parser.write(xml).close();
  return text.trim().slice(0, textLimit + 1);
}

try {
  const texts = [];
  for (const { type, data } of workerData) {
    const buffer = Buffer.from(data, 'base64');
    texts.push(await (type === 'pdf' ? readPdf(buffer) : readWord(buffer)));
  }
  parentPort.postMessage({ texts });
} catch { parentPort.postMessage({ error: true }); }
