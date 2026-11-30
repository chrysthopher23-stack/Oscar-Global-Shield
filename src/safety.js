import { isIP } from 'node:net';
import { getDomain } from 'tldts';
export { GeminiLimiter, geminiModels } from './providers/limits.js';

export function safeWebUrl(value) {
  let url;
  try { url = new URL(value); } catch { return null; }
  const host = url.hostname.toLowerCase().replace(/\.$/, '');
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password || url.port ||
      !host.includes('.') || isIP(host) || /\.(local|localhost|internal|lan|home|test|invalid|onion)$/i.test(host)) return null;
  url.hostname = host;
  url.search = '';
  url.hash = '';
  return url;
}

export function publicSearchTerm(value) {
  if (typeof value !== 'string') return '';
  return value.normalize('NFKC').replace(/[^\p{L}\p{N}\s.,&'’()-]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 100);
}

export const normalizedName = value => String(value ?? '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().match(/[\p{L}\p{N}]+/gu)?.join(' ') ?? '';

export function redact(text) {
  return text.replaceAll('\\/', '/')
    .replace(/https?:\/\/[^\s<>"']+/giu, match => safeWebUrl(match)?.hostname ?? '[URL]')
    .replace(/[\p{L}\p{N}._%+-]+@[\p{L}\p{N}.-]+\.[\p{L}]{2,}/giu, '[email]')
    .replace(/\b\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}\b|(?<![\d*])[\d*]{3}\.[\d*]{3}\.[\d*]{3}-[\d*]{2}(?![\d*])/g, '[ID]')
    .replace(/(?:\+?\d[ .()-]?){9,}\d/g, '[ID]')
    .replace(/\b(?:AIza[\w-]{30,}|AQ\.[\w-]{30,}|wk_[\w-]{20,}|gh[pousr]_\w{20,}|sk_[\w-]{20,}|slr_live_[\w-]{10,})\b/g, '[key]');
}

export function sourceGroup(url) {
  const parts = url.hostname.replace(/^www\./, '').split('.');
  // Some public portals use www directly under the government suffix. Retain the actual host.
  if (url.hostname.startsWith('www.') && /^(?:gov|govt|gouv|go|leg)\.[a-z]{2}$/u.test(parts.join('.'))) return url.hostname;
  return getDomain(url.hostname, { allowPrivateDomains: true }) || url.hostname;
}
