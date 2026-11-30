import { createHmac, randomBytes } from 'node:crypto';
import { safeWebUrl, sourceGroup } from './safety.js';

const officialHomes = new Map([
  ['google.com', 'https://www.google.com/'],
  ['apple.com', 'https://www.apple.com/'],
  ['amazon.com', 'https://www.amazon.com/'],
  ['microsoft.com', 'https://www.microsoft.com/'],
  ['gov.br', 'https://www.gov.br/'],
  ['gov.uk', 'https://www.gov.uk/help/about-govuk'],
  ['bb.com.br', 'https://www.bb.com.br/'],
  ['caixa.gov.br', 'https://www.caixa.gov.br/'],
  ['itau.com.br', 'https://www.itau.com.br/'],
  ['nubank.com.br', 'https://nubank.com.br/'],
  ['irs.gov', 'https://www.irs.gov/'],
  ['bund.de', 'https://www.bund.de/'],
  ['india.gov.in', 'https://www.india.gov.in/'],
  ['registry.gov.in', 'https://registry.gov.in/'],
  ['gov.cn', 'https://www.gov.cn/'],
  ['paypal.com', 'https://www.paypal.com/'],
  ['whatsapp.com', 'https://www.whatsapp.com/'],
  ['mercadolivre.com.br', 'https://www.mercadolivre.com.br/'],
  ['visa.com', 'https://www.visa.com/'],
  ['mastercard.com', 'https://www.mastercard.com/'],
  ['wise.com', 'https://wise.com/'],
  ['chase.com', 'https://www.chase.com/'],
  ['hsbc.com', 'https://www.hsbc.com/'],
  ['santander.com.br', 'https://www.santander.com.br/'],
  ['bradesco.com.br', 'https://www.bradesco.com.br/'],
  ['github.com', 'https://github.com/'],
  ['linkedin.com', 'https://www.linkedin.com/'],
  ['wikipedia.org', 'https://www.wikipedia.org/'],
  ['youtube.com', 'https://www.youtube.com/'],
  ['instagram.com', 'https://www.instagram.com/'],
]);
const brCategories = 'https://registro.br/dominio/categorias/';
export function embeddedBrand(hostname) {
  const host = hostname.toLowerCase().replace(/\.$/u, '');
  for (const brand of officialHomes.keys()) {
    if (host === brand || host.endsWith('.' + brand)) continue;
    if (('.' + host + '.').includes('.' + brand + '.')) {
      return { host, brand, root: sourceGroup(new URL('https://' + host)) };
    }
  }
  return null;
}
const governmentDomains = new Map([
  ['gov.br', brCategories], ['jus.br', brCategories], ['leg.br', brCategories], ['mil.br', brCategories],
  ['gov', 'https://get.gov/domains/eligibility/'],
  ['mil', 'https://www.iana.org/domains/root/db/mil.html'],
  ['bund.de', 'https://verwaltung.bund.de/portal/'],
  ['gov.in', 'https://registry.gov.in/'],
  ['gov.cn', 'https://www.moe.gov.cn/s78/A01/A01_ztzl/A01_zfpc/A01_xgwj/201906/t20190625_387570.html'],
  ['gob.es', 'https://www.dominios.es/es/registra-un-dominio/como-registrar-dominio'],
  ['gob.mx', 'https://www.gob.mx/'],
]);
const hostPattern = '(?:[a-z\\d](?:[a-z\\d-]{0,61}[a-z\\d])?\\.)+(?:[a-z]{2,63}|xn--[a-z\\d-]{2,59})';
const plainAddress = new RegExp(`^(?:https?://)?${hostPattern}/?$`, 'iu');
const linkPattern = new RegExp(`https?://[^\\s<>"'，。！？》）]+|(?<![@.:/\\p{L}\\p{N}-])${hostPattern}(?:[/?#][^\\s<>"'，。！？》）]*)?(?![\\p{L}\\p{N}.@-])`, 'giu');
const reserved = /\.(?:example|invalid|test|localhost)$/iu;
const trivial = /^(?:oi|ol[aá]|teste|test(?:ing)?|hello|hi|hola|hallo|hey|bonjour|asdf|qwerty|123|你好|测试|नमस्ते)\s*[.!?！。？]*$/iu;
const shortSecurityTerm = /\b(?:pix|otp|sms|senha|golpe|fraude|scam|phishing|cnpj|ein|ltda|ltd|llc)\b|密码|诈骗|धोखा/iu;
export const corporateSuffix = /(?:^|\s)(?:Ltd|LLC|PLC|Inc|GmbH|SARL|SAS|S\.?A\.?|Ltda|Eireli|Corp|Co\.|Pvt\.?\s+Ltd)\.?\s*$/iu;
export const taxIdentifierMention = /\b(?:cnpj|ein|firmenbuch|companies house|company registration number|corporate number)\b|法人番号|统一社会信用代码/iu;
const inlineSuffix = /(?<=\s)(?:Ltd|LLC|PLC|Inc|GmbH|SARL|SAS|S\.A\.?|Ltda|Eireli|Corp|Co\.|Pvt\.?\s+Ltd)\.?(?=$|[\s,;:!?])/giu;
const namePrefix = /(?:^|[^\p{L}\p{N}])((?:\p{Lu}[\p{L}\p{N}&'’-]*[ \t]+){1,4})$/u;
const promptVerbs = new Set(['verify', 'check', 'confirm', 'contact', 'identify', 'pay', 'is', 'verifique', 'confirme', 'consulte', 'pague']);

export function namedCompanyIn(text) {
  const names = new Set();
  for (const match of text.matchAll(inlineSuffix)) {
    const candidate = text.slice(Math.max(0, match.index - 100), match.index).match(namePrefix)?.[1]?.trim().split(/[ \t]+/u) ?? [];
    while (candidate.length && promptVerbs.has(candidate[0].toLowerCase())) candidate.shift();
    if (candidate.length) names.add(`${candidate.join(' ')} ${match[0]}`);
  }
  return names.size === 1 ? [...names][0] : '';
}

export function firstPublicLink(text) {
  for (const [match] of text.matchAll(linkPattern)) {
    const value = match.replace(/[\]),.!?]+$/u, '');
    const url = safeWebUrl(/^https?:\/\//iu.test(value) ? value : `https://${value}`);
    if (url && !reserved.test(url.hostname)) return url;
  }
  return null;
}

export function governmentNamespace(hostname) {
  for (const [suffix, reference] of governmentDomains) {
    if (hostname.endsWith(`.${suffix}`) && hostname !== `www.${suffix}`) return { suffix, reference };
  }
  return null;
}

export function homepageOnly(input) {
  if (input.subject || input.documents.length || input.images.length || input.kind === 'company') return null;
  const text = input.content.trim();
  const url = plainAddress.test(text) ? firstPublicLink(text) : null;
  return url && url.hostname.length <= 253 ? url : null;
}

export function quickIntake(input, hasRiskContent) {
  if (input.subject || input.documents.length || input.images.length || input.kind === 'company') return null;
  const text = input.content.trim();
  const url = homepageOnly(input);
  if (url) {
    const host = url.hostname.replace(/^www\./u, '');
    const reference = officialHomes.get(host);
    if (reference) return { kind: 'official', host, reference };
    const government = governmentNamespace(url.hostname);
    if (government) return { kind: 'government', host: url.hostname, ...government };
  }
  if (!hasRiskContent && !firstPublicLink(text) && (trivial.test(text) ||
      text.length < 12 && !shortSecurityTerm.test(text) && !/[?？؟]/u.test(text))) return { kind: 'short' };
  return null;
}

const greeting = /^(?:(?:ol[áa]|oi|hi|hello|hola|hallo|bonjour|salut|halo|hai|привет|здравствуйте|مرحب[ًاا]+|أهلًا|أهلا|नमस्ते|प्रिय)[ \t]+\p{L}[\p{L}\p{M}'’-]{1,24}(?:[ \t]+\p{L}[\p{L}\p{M}'’-]{1,24}){0,2}|(?:您好|你好|亲爱的)[ \t]*\p{Script=Han}{1,5})[ \t]*[,!:،，：！][ \t]*/iu;
const trackingReference = /(?<![\p{L}\p{N}])(pedido|objeto|encomenda|order|parcel|package|shipment|tracking|env[ií]o|paket|sendung|colis|commande|pesanan|kiriman|посылка|заказ|الطلب|الشحنة)\s*(?:#|№|n[º°.]\s*#?)\s*[a-z\p{Nd}-]{4,32}(?![\p{L}\p{N}-])/giu;
const deliveryContext = /\b(?:pedido|encomenda|entrega|taxado|pacote|parcel|delivery|package|shipment|paquete|env[ií]o|paket|lieferung|colis|livraison|commande|kiriman|pengiriman|pesanan)\b|посылк|доставк|الطرد|الشحنة|التوصيل|包裹|派送|पार्सल/iu;
const privateHint = /@|https?:|\bwww\.|\b(?:cpf|cnpj|endere[cç]o|address|passport|passaporte|anexo|attachment|adresse|passeport|alamat|paspor|lampiran)\b|адрес|паспорт|вложени|العنوان|جواز السفر|المرفق|\d{3}[ .-]\d{3}[ .-]\d{3}/iu;
const ephemeralSecret = randomBytes(32);

export function patternCacheKey(input, providers, { link, contactGroup, organization }, { demand, signals, memory, law }) {
  if (!input.external || input.kind !== 'message' || input.subject || input.documents.length || input.images.length ||
      memory.length || link || contactGroup || organization || law || !demand || !signals.length) return null;
  const message = input.content.trim();
  if (message.length < 24 || message.length > 400 || !deliveryContext.test(message) || privateHint.test(message)) return null;
  // Normalize only explicit order references. Amounts, dates and other digits stay significant.
  const normalized = message.normalize('NFC').replace(greeting, '')
    .replace(trackingReference, (match, label) => /\p{Nd}/u.test(match.slice(label.length)) ? `${label} [ORDER]` : match)
    .toLowerCase().replace(/\s+/gu, ' ').trim();
  const key = createHmac('sha256', providers.patternCacheSecret || ephemeralSecret)
    .update(JSON.stringify(['pattern-2', input.locale, input.market, normalized])).digest('hex');
  return `soteria:pattern:${key}`;
}
