import { matchingQuote } from './analysis.js';
import { redact, sourceGroup } from './safety.js';

const publicMailbox = /^(?:support|help|contact|info|service|enquir(?:ies|y)|customerservice|customer\.service|customercare|care|atendimento|sac|contato|contacto|servicioalcliente|kontakt|kundenservice|hotline|office|vendas|televendas|sales|ventas|comercial|vertrieb|ouvidoria)@[a-z0-9.-]+\.[a-z]{2,63}$/i;
const phoneNumber = /(?:\+\s*)?\(?\d(?:[(). -]*\d){6,14}/g;
const phoneContext = /\b(?:telefone|tel|phone|call|hotline|customer service|atendimento|sac|telefon|kundendienst|teléfono|téléphone|contact|contato|televendas|vendas|sales|whatsapp|ouvidoria)\b|телефон|客服|电话|電話|お問い合わせ|फ़ोन/iu;
const registrationContext = /\b(?:cnpj|company (?:registration )?(?:no|number)|handelsregister|registration number|número de registro empresarial)\b|统一社会信用代码|法人番号/iu;
const registrationValue = /\b(?:\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}|[A-Z]{0,4}\d{5,18})\b/gu;
const contactContext = /\b(?:address|endereço|dirección|anschrift|e-mail|email)\b|地址|所在地|पता/iu;
const publicIndependence = /sem (?:qualquer |nenhum )?v[ií]nculo (?:governamental|com o governo)|n[aã]o (?:possui|tem|mant[eé]m) (?:qualquer |nenhum )?v[ií]nculo (?:governamental|com o governo)|(?:no (?:government|governmental) affiliation|not affiliated with (?:any |the )?government)|sin (?:ningún )?v[ií]nculo gubernamental|keine staatliche Zugehörigkeit|与政府无关|किसी सरकारी संस्था से संबद्ध नहीं/iu;
const serviceLabel = /\b(?:atendimento ao cliente|servicio al cliente|customer (?:service|support)|televendas|vendas|sales|ventas|sac|ouvidoria|kundendienst|vertrieb|whatsapp)\b|客户服务|客服|销售|ग्राहक सेवा|बिक्री/iu;
const normalize = value => value.normalize('NFKC').toLowerCase().replace(/\s+/gu, ' ').trim();

export function contactExcerpt(text) {
  const publicValues = [];
  const keep = value => {
    publicValues.push(value);
    return `[public-channel-${publicValues.length - 1}]`;
  };
  const lines = text.slice(0, 32_000).split('\n');
  const withContacts = lines.flatMap((line, index) => {
    const context = `${lines[index - 1] ?? ''} ${line}`;
    const registration = registrationContext.test(context);
    const phone = phoneContext.test(context);
    if (text.length > 1_400 && !registration && !phone && !contactContext.test(context) && !line.includes('@')) return [];
    let mail = line.replace(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,63}/gi, value => publicMailbox.test(value) ? keep(value) : value);
    if (registration) mail = mail.replace(registrationValue, keep);
    return phone ? mail.replace(phoneNumber, (value, offset) =>
      /[\d\p{L}]/u.test(mail[offset - 1] ?? '') || /[\d\p{L}]/u.test(mail[offset + value.length] ?? '') ? value : keep(value)) : mail;
  }).join('\n').slice(0, 6_000);
  return redact(withContacts).replace(/\[public-channel-(\d+)\]/g, (_, index) => publicValues[index] ?? '');
}

export function getBusinessContacts(result, sources, siteHost, findings, publisher) {
  const verified = siteHost && findings[0]?.status === 'confirmed' && findings[0].citations.length;
  if (!verified && !publisher) return [];
  const website = verified ? siteHost : publisher.domain;
  const contacts = [{ kind: verified ? 'businessWebsite' : 'businessPublishedWebsite', value: website,
    sourceId: verified ? findings[0].citations[0] : publisher.id }];
  const trustedGroup = sourceGroup(new URL(`https://${website}`));
  const host = website.replace(/^www\./u, '');
  const eligibleSources = sources.filter(entry => entry.contactExcerpt && (entry.domain.replace(/^www\./u, '') === host ||
    (host === trustedGroup || publisher) && entry.group === trustedGroup));
  const reported = Array.isArray(result?.contacts) ? result.contacts.slice(0, 24) : [];
  const candidates = [...reported, ...eligibleSources.flatMap(publishedChannels)];
  const seen = new Map();
  for (const row of candidates) {
    const { kind, value, quote, label, sourceId } = row ?? {};
    const source = eligibleSources.find(entry => entry.id === sourceId);
    if (!source?.contactExcerpt || !['businessPhone', 'businessEmail', 'businessAddress', 'businessRegistration'].includes(kind) ||
        typeof value !== 'string' || typeof quote !== 'string' || value.length > 180 || !value.trim() ||
        !matchingQuote(quote, source.contactExcerpt) || !normalize(quote).includes(normalize(value))) continue;
    if (kind === 'businessEmail' && (!publicMailbox.test(value) || sourceGroup(new URL(`https://${value.split('@')[1]}`)) !== trustedGroup)) continue;
    if (kind === 'businessPhone' && (!/^[+\d(). -]+$/.test(value) || !/^\d{7,15}$/.test(value.replace(/\D/g, '')))) continue;
    if (kind === 'businessAddress' && (normalize(value).length < 12 || !/\p{L}/u.test(value) || /@|\[(?:ID|email|key|URL)\]/i.test(value))) continue;
    if (kind === 'businessRegistration' && (!registrationContext.test(quote) || !/^(?:[\d./-]{10,18}|[A-Z]{0,4}\d{5,18})$/i.test(value))) continue;
    const key = `${kind}:${kind === 'businessPhone' || kind === 'businessRegistration' ? value.replace(/[^\p{L}\p{N}]/gu, '') : normalize(value)}`;
    const publishedLabel = typeof label === 'string' && label.trim().length <= 65 && normalize(quote).includes(normalize(label)) ? redact(label.trim()) : '';
    const existing = seen.get(key);
    const contact = { kind, value, sourceId, ...(publishedLabel ? { label: publishedLabel } : {}) };
    if (existing !== undefined) {
      if (!contacts[existing].label && publishedLabel) contacts[existing] = contact;
      continue;
    }
    seen.set(key, contacts.length);
    contacts.push(contact);
    if (contacts.length >= 24) break;
  }
  return contacts;
}

function publishedChannels(source) {
  const lines = source.contactExcerpt.split('\n');
  return lines.flatMap((line, index) => {
    const previous = lines[index - 1]?.trim() ?? '';
    const nearbyHeading = previous.length < 50 && phoneContext.test(previous) ? previous : '';
    const label = (line.match(serviceLabel) ?? nearbyHeading.match(serviceLabel))?.[0];
    const quote = nearbyHeading ? `${previous}\n${line}` : line;
    const emails = [...line.matchAll(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,63}/giu)].map(([value]) =>
      ({ kind: 'businessEmail', value, label, quote, sourceId: source.id }));
    const explicitlyPhone = phoneContext.test(line) || nearbyHeading && /^[-\s+\d().]+$/u.test(line);
    if (!explicitlyPhone || registrationContext.test(line) || /\[ID\]/iu.test(line)) return emails;
    return [...emails, ...[...line.matchAll(phoneNumber)].map(([value]) =>
      ({ kind: 'businessPhone', value, label, quote, sourceId: source.id }))];
  });
}

export function scopePublisherFindings(findings, sources, publisher) {
  return publisher ? findings.map(row => row.status === 'confirmed' && publicIndependence.test(row.claim) &&
    row.citations.length && row.citations.every(id => sources.some(source => source.id === id && source.group === publisher.group)) ?
    { ...row, status: 'published' } : row) : findings;
}

export function getAffiliationDisclosure(result, sources, publisher) {
  if (!publisher) return null;
  const { name, sourceId, quote } = result?.affiliation ?? {};
  const owned = sources.filter(source => source.group === publisher.group);
  const source = owned.find(entry => entry.id === sourceId);
  if (source && typeof name === 'string' && name.trim() && typeof quote === 'string' && publicIndependence.test(quote) &&
      [source.excerpt, source.pageText].some(text => text && matchingQuote(quote, text))) {
    return { name: redact(name).slice(0, 80), quote: redact(quote).slice(0, 450), sourceId };
  }
  const sentences = new Intl.Segmenter(undefined, { granularity: 'sentence' });
  for (const entry of owned) {
    const text = `${entry.excerpt}\n${entry.pageText ?? ''}`;
    const match = [...sentences.segment(text)].find(({ segment }) => publicIndependence.test(segment));
    if (match) return { quote: redact(match.segment.trim()).slice(0, 450), sourceId: entry.id };
  }
  return null;
}
