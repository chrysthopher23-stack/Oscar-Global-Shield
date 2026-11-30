import { matchingQuote } from './analysis.js';
import { normalizedName, redact, sourceGroup } from './safety.js';
import { labelledRegistrations, registrationTag } from './company-registry.js';

const publicMailbox = /^(?:support|help|contact|info|service|enquir(?:ies|y)|customer[._-]?service|customercare|care|atendimento|sac|contato|contacto|servicioalcliente|kontakt|kundenservice|hotline|office|holding|vendas|televendas|sales|ventas|comercial|vertrieb|ouvidoria|suporte|soporte|assistance|serviceclient|press|media|billing|presse|imprensa|reclamacoes)(?:[._-](?:[a-z]{2,3}|[a-z]{2}-[a-z]{2}|online|help|support|sales|team|geral))?@[a-z0-9.-]+\.[a-z]{2,63}$/iu;
const phoneNumber = /(?:\+\s*)?\(?\d(?:[(). -]*\d){6,14}/g;
const phoneContext = /\b(?:telefones?|tel|dial|contactez|appelez|phones?|call|helpline|hotline|customer (?:service|support)|technical support|suporte|soporte|atendimento|sac|telefon|kundendienst|teléfono|téléphone|contact|contato|televendas|vendas|sales|whatsapp|ouvidoria)\b|телефон|客服|电话|電話|お問い合わせ|फ़ोन|전화/iu;
const shortPhone = /(?:^|[^\d])(?:contactez\s+[\p{L} -]{1,45}?\s+au|appelez(?: le)?|dial|tel\.?|telefone|phone|helpline|hotline|call|SAC|kundendienst|телефон|电话|電話|फ़ोन|전화)\s*(?:(?:number|at|on|is)\s+){0,2}[:：(]?\s*(\d{3,6})(?!\d|[-. ]\d)/iu;
const austrianRegistryContext = /\b(?:Firmenbuch(?:nummer)?|FN)\b/iu;
const austrianRegistryNumber = /\b(?:FN\s*)?([1-9]\d{0,5})\s*([a-z])\b/iu;
const austrianEntity = /\b(?:AG|Aktiengesellschaft|GmbH(?:\s*&\s*Co\.?\s*KG)?|KG|OG|SE)\s*$/iu;
const publishedAlias = /\((?:im Folgenden|hereinafter referred to as|hereinafter)\s+([^)]+)\)/iu;
const contactContext = /\b(?:address|endereço|dirección|anschrift|adresse|e-mail|email)\b|地址|所在地|पता|주소|адрес/iu;
const labelledAddress = /(?:^|[.:;|]\s*)(?:\*{0,2})(?:registered (?:office )?address|registered office|head office address|endereço(?: da sede)?|dirección(?: de la sede)?|anschrift|adresse du siège|юридический адрес|注册地址|公司地址|本社所在地|所在地|본사 주소|कार्यालय पता)\s*\*{0,2}\s*[:：]\s*\*{0,2}\s*([^|\n]{6,160})/iu;
const registeredOfficeWithPostalCode = /\bsediad[ao](?: e estabelecid[ao])? em\s+([^|\n]{10,150}?\bcep\s*\.?\s*:?\s*\d{2}\.?\d{3}-?\d{3})\b/iu;
const brazilianOffice = /(?:^|[^\p{L}])((?:Av\.|Avenida|Rua|Alameda|Travessa)\s+[\p{L} .'-]{2,70},?\s+(?:n[º°o.]?\s*)?\d{1,6}\b[^|\n@]{0,95}?(?:\/[A-Z]{2}\b|\bCEP\s*:?\s*\d{5}-?\d{3}))/iu;
const streetLine = /^[\p{L}][\p{L} .'-]{3,80}\s+\d{1,5}[\p{L}]?(?:[-/]\d{1,5})?$/u;
const postalLocality = /^(?:[A-Z]{1,2}-)?\d{4,6}\s+[\p{L}][\p{L} .'-]{1,72}$/u;
const publicIndependence = /sem (?:qualquer |nenhum )?v[ií]nculo (?:governamental|com o governo)|n[aã]o (?:possui|tem|mant[eé]m) (?:qualquer |nenhum )?v[ií]nculo (?:governamental|com o governo)|(?:no (?:government|governmental) affiliation|not affiliated with (?:any |the )?government)|sin (?:ningún )?v[ií]nculo gubernamental|keine staatliche Zugehörigkeit|与政府无关|किसी सरकारी संस्था से संबद्ध नहीं/iu;
const serviceLabel = /\b(?:atendimento ao cliente|servicio al cliente|customer (?:service|support)|technical support|suporte t[eé]cnico|service client|televendas|vendas|sales|ventas|sac|ouvidoria|ombudsman|kundendienst|vertrieb|whatsapp|helpline|hotline|suporte|soporte|support)\b|客户服务|客服|销售|ग्राहक सेवा|बिक्री|サポート|営業|고객센터|поддержка/iu;
const normalize = value => value.normalize('NFKC').toLowerCase().replace(/\s+/gu, ' ').trim();

function brazilianOfficeKey(value) {
  // Require matching street, number, room, district and city before merging differently formatted offices.
  const address = normalizedName(value).replace(/^av /u, 'avenida ').replace(/ (?:no|n) (?=\d)/u, ' ');
  const explicit = address.match(/^((?:avenida|rua) .+? \d+ sala \d+ .+?) municipio de (.+?) estado de /u);
  if (explicit) {
    const state = address.split(' estado de ')[1].split(' cep ')[0];
    return explicit[1] + ' ' + explicit[2] + ' ' + (state === 'sao paulo' ? 'sp' : state);
  }
  return address.match(/^((?:avenida|rua) .+? \d+ sala \d+ .+? [a-z]{2})(?: cep \d+.*)?$/u)?.[1] || '';
}

// Compare the street and building number only. Formatting, suites and ZIP codes vary across publications.
export function compareSenderOffice(text, contacts) {
  const street = /^(rua|av\.?|avenida|alameda|travessa)\s+([\p{L}][\p{L} .'-]{1,65}?),?\s+(?:n[º°.]?\s*)?(\d{1,6})\b/iu;
  const footer = text.split(/\r?\n/u).slice(-35).map(line => line.trim().match(street)).filter(Boolean);
  if (footer.length !== 1) return null;
  const offices = contacts.filter(row => row.kind === 'businessAddress');
  const key = match => normalizedName(match[1]).replace(/^av$/u, 'avenida') + ' ' + normalizedName(match[2]) + ' ' + match[3];
  if (!offices.length || offices.some(row => {
    const official = row.value.match(street);
    return !official || key(official) === key(footer[0]);
  })) return null;
  return { kind: 'address', observed: footer[0][0], published: offices[0].value, sourceId: offices[0].sourceId };
}

export function contactExcerpt(text) {
  const publicValues = [];
  const keep = value => {
    publicValues.push(value);
    return `[public-channel-${publicValues.length - 1}]`;
  };
  const lines = text.slice(0, 32_000).replaceAll('\\/', '/').replace(/\[([^\]\n]{0,120})\]\(mailto:([^\s)?]+)(?:\?[^)\n]*)?\)/giu,
    (_, label, email) => normalize(label).includes(normalize(email)) ? label : `${label} ${email}`)
    .replace(/\[([^\]\n]{0,120})\]\(tel:(\+?\d[\d(). -]{5,20})\)/giu,
      (_, label, number) => normalize(label).includes(normalize(number)) ? `Telefone: ${label}` : `Telefone: ${label} ${number}`)
    .replace(/https?:\/\/(?:wa\.me\/(\d{8,15})(?![\d/])|api\.whatsapp\.com\/send\?phone=(\d{8,15})(?!\d))(?:[?&][^\s)>]*)?/giu,
      (_, pathNumber, queryNumber) => `WhatsApp: +${pathNumber || queryNumber}`)
    .split(/\n|\s*[|;•]\s*/u).map(line => line.trim()).filter(Boolean);
  const withContacts = lines.flatMap((line, index) => {
    line = line.normalize('NFKC');
    const context = `${lines[index - 1] ?? ''} ${line}`;
    const registration = registrationTag.test(context) || austrianRegistryContext.test(context);
    const phone = phoneContext.test(context);
    const addressLine = brazilianOffice.test(line) || registeredOfficeWithPostalCode.test(line) || postalLocality.test(line.trim()) ||
      postalLocality.test(lines[index + 1]?.trim() ?? '') && streetLine.test(line.trim());
    if (text.length > 1_400 && !registration && !phone && !addressLine && !contactContext.test(context) && !line.includes('@') &&
        !austrianEntity.test(line) && !publishedAlias.test(line)) return [];
    let mail = line.replace(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,63}/gi, value => publicMailbox.test(value) ? keep(value) : value);
    const registrations = labelledRegistrations(line);
    for (const { raw } of registrations) mail = mail.replace(raw, keep(raw));
    if (!registrations.length && registrationTag.test(lines[index - 1] ?? '') && /^\s*[A-Z\d./-]{5,22}\s*$/iu.test(mail)) {
      mail = keep(mail.trim());
    }
    return phone ? mail.replace(phoneNumber, (value, offset) =>
      /[\d\p{L}]/u.test(mail[offset - 1] ?? '') || /[\d\p{L}]/u.test(mail[offset + value.length] ?? '') ? value : keep(value)) : mail;
  }).join('\n').slice(0, 6_000);
  return redact(withContacts).replace(/\[public-channel-(\d+)\]/g, (_, index) => publicValues[index] ?? '');
}

function registrationOwner(source, number, organization) {
  const name = value => normalizedName(value).replace(/\baktiengesellschaft\b/gu, 'ag').replace(/\s+ag$/u, '');
  const expected = name(organization);
  if (!expected) return false;
  return [source.excerpt, source.pageText, source.contactExcerpt].some(text => {
    let owner = '';
    let headingIndex = 0;
    return text?.split('\n').some((line, index, lines) => {
      const heading = line.replace(/^[\s*#>]+|[\s*]+$/gu, '').replace(/^(?:Medieninhaber|publisher|Firma)\s*:\s*/iu, '');
      const entity = heading.match(publishedAlias)?.[1] || heading;
      if (entity.length < 120 && austrianEntity.test(entity)) {
        owner = name(entity);
        headingIndex = index;
      }
      const context = `${lines[index - 1] ?? ''} ${line}`;
      const match = austrianRegistryContext.test(context) && line.match(austrianRegistryNumber);
      return owner === expected && index - headingIndex <= 12 && match &&
        `${match[1]}${match[2].toLowerCase()}` === number;
    });
  });
}

export function getBusinessContacts(result, sources, siteHost, findings, publisher, organization = '') {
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
  const candidates = [...reported, ...eligibleSources.flatMap(source => publishedChannels(source, organization))];
  const seen = new Map();
  for (const row of candidates) {
    const { kind, value, quote, label, sourceId } = row ?? {};
    const source = eligibleSources.find(entry => entry.id === sourceId);
    if (!source?.contactExcerpt || !['businessPhone', 'businessEmail', 'businessAddress', 'businessRegistration'].includes(kind) ||
        typeof value !== 'string' || typeof quote !== 'string' || value.length > 180 || !value.trim() ||
        !matchingQuote(quote, source.contactExcerpt) || !normalize(quote).includes(normalize(value))) continue;
    if (kind === 'businessEmail' && (!publicMailbox.test(value) || sourceGroup(new URL(`https://${value.split('@')[1]}`)) !== trustedGroup)) continue;
    if (kind === 'businessPhone' && (!/^[+\d(). -]+$/.test(value) ||
        !/^\d{7,15}$/.test(value.replace(/\D/g, '')) && !quote.split('\n').some(line => line.match(shortPhone)?.[1] === value))) continue;
    if (kind === 'businessPhone' && /\.jp$/iu.test(source.domain) && /^\d{3}-\d{4}$/u.test(value.trim())) continue;
    if (kind === 'businessAddress' && (normalize(value).length < 6 || !/\p{L}/u.test(value) || /@|\uFFFD|\[(?:ID|email|key|URL)\]/iu.test(value))) continue;
    const austrianNumber = kind === 'businessRegistration' && /\.at$/iu.test(source.domain) && austrianRegistryContext.test(quote) && value.trim().match(austrianRegistryNumber);
    if (kind === 'businessRegistration' && !austrianNumber &&
        !quote.split('\n').some((line, index, lines) => labelledRegistrations(line).concat(labelledRegistrations(`${lines[index - 1] ?? ''} ${line}`))
          .some(entry => normalize(entry.value) === normalize(value) || normalize(entry.raw) === normalize(value)))) continue;
    const displayValue = austrianNumber ? `${austrianNumber[1]}${austrianNumber[2].toLowerCase()}` : value;
    if (austrianNumber && !registrationOwner(source, displayValue, organization)) continue;
    const office = kind === 'businessAddress' && value.match(/^(.+?)\s+((?:[A-Z]{1,2}-)?\d{4,6})\s+[\p{L}][\p{L} .'-]+$/u);
    const identity = office && streetLine.test(office[1]) ? `${source.domain}:${normalizedName(office[1])}:${office[2]}` :
      kind === 'businessPhone' || kind === 'businessRegistration' ? displayValue.replace(/[^\p{L}\p{N}]/gu, '') : normalize(value);
    const officeKey = kind === 'businessAddress' && /\.br$/iu.test(source.domain) && brazilianOfficeKey(displayValue);
    const key = `${kind}:${officeKey || identity}`;
    const publishedLabel = typeof label === 'string' && label.trim().length <= 65 && normalize(quote).includes(normalize(label)) ? redact(label.trim()) : '';
    const existing = seen.get(key) ?? new Map();
    const role = ['businessPhone', 'businessEmail'].includes(kind) ? normalizedName(publishedLabel) : '';
    const contact = { kind, value: displayValue, sourceId, ...(publishedLabel ? { label: publishedLabel } : {}) };
    if (existing.has(role) || !role && existing.size) continue;
    if (role && existing.has('')) {
      const index = existing.get('');
      contacts[index] = contact;
      existing.delete('');
      existing.set(role, index);
    } else {
      existing.set(role, contacts.length);
      contacts.push(contact);
    }
    seen.set(key, existing);
  }
  return contacts;
}

function publishedChannels(source, organization) {
  const lines = source.contactExcerpt.split('\n').map(line => line.trim()).filter(Boolean);
  const company = normalizedName(organization);
  return lines.flatMap((line, index) => {
    const previous = lines[index - 1]?.trim() ?? '';
    const registryContext = austrianRegistryContext.test(line) ? line : austrianRegistryContext.test(previous) ? `${previous}\n${line}` : '';
    const registration = /\.at$/iu.test(source.domain) && registryContext && line.match(austrianRegistryNumber);
    if (registration) return [{ kind: 'businessRegistration', value: registration[0], quote: registryContext, sourceId: source.id }];
    const nearbyHeading = previous.length < 50 && phoneContext.test(previous) ? previous : '';
    const label = (line.match(serviceLabel) ?? nearbyHeading.match(serviceLabel))?.[0];
    const labelAt = index => [...line.slice(0, index).replace(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,63}/giu, '')
      .matchAll(new RegExp(serviceLabel.source, 'giu'))].at(-1)?.[0] || label;
    const quote = nearbyHeading ? `${previous}\n${line}` : line;
    const registrationText = registrationTag.test(line) ? line :
      registrationTag.test(previous) && /^\s*[A-Z\d./-]{5,22}\s*$/iu.test(line) ? `${previous}\n${line}` : '';
    const numbers = labelledRegistrations(registrationText.replace('\n', ' ')).map(({ value, label }) =>
      ({ kind: 'businessRegistration', value, label, quote: registrationText, sourceId: source.id }));
    const address = (line.match(labelledAddress)?.[1] ?? line.match(registeredOfficeWithPostalCode)?.[1] ??
      (/\.br$/iu.test(source.domain) && line.match(brazilianOffice)?.[1] || undefined))?.trim();
    const heading = lines[index - 2] ?? '';
    const companyHeading = normalizedName(heading.match(publishedAlias)?.[1] || heading);
    const postal = company && companyHeading === company && streetLine.test(previous) && postalLocality.test(line);
    const details = address || postal ? [...numbers, { kind: 'businessAddress', value: address || `${previous} ${line}`,
      quote: address ? line : `${previous}\n${line}`, sourceId: source.id }] : numbers;
    const emails = [...line.matchAll(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,63}/giu)].map(match =>
      ({ kind: 'businessEmail', value: match[0], label: labelAt(match.index), quote, sourceId: source.id }));
    const explicitlyPhone = phoneContext.test(line) || nearbyHeading && /^[-\s+\d().]+$/u.test(line);
    if (!explicitlyPhone || registrationText || /\[ID\]/iu.test(line)) return [...details, ...emails];
    const phones = [...line.matchAll(phoneNumber)];
    const short = line.match(shortPhone)?.[1];
    if (!phones.length && short) phones.push([short]);
    return [...details, ...emails, ...phones.map(match =>
      ({ kind: 'businessPhone', value: match[0], label: labelAt(match.index ?? line.length), quote, sourceId: source.id }))];
  });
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
