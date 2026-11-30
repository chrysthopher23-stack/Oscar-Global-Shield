import { normalizedName, sourceGroup } from './safety.js';
import { matchingQuote } from './analysis.js';
import { governmentNamespace } from './soteria-routing.js';

const personal = /^(?:gmail\.com|googlemail\.com|outlook\.[a-z.]+|live\.[a-z.]+|hotmail\.[a-z.]+|yahoo\.[a-z.]+|icloud\.com|proton\.me|protonmail\.com|gmx\.[a-z.]+|yandex\.[a-z.]+|mail\.ru|qq\.com|163\.com|(?:uol|bol|terra)\.com\.br)$/iu;
export const isPersonalHost = host => Boolean(host && personal.test(sourceGroup(new URL('https://' + host))));

// Remove recipients, including corporate inboxes, but retain the sender and links in the body.
export function withoutRecipients(text) {
  return text.replace(/^[ \t]*(?:este e-?mail foi enviado para|enviado para|(?:this (?:e-?mail|message) was )?sent to|destinat[áa]rio|enviado a|gesendet an|收件人|प्राप्तकर्ता|para|to|cc|bcc|cco|an)[ \t]*[:：][ \t]*[^\r\n]*@[^\r\n]*$/gimu, '')
    .replace(/^\s*(?:to|para|an|收件人|प्राप्तकर्ता)\s+[^<>\n]{0,64}<[^<>\s]+@[^<>\s]+>[ \t]*$/gimu, '');
}

export function senderName(host, text) {
  const token = host.split('.')[0];
  const matches = text.match(/[\p{L}\p{N}-]+/gu)?.filter(word => normalizedName(word) === token) || [];
  return matches.find(word => word !== word.toLowerCase()) || token;
}

// Official publication scopes; never construct a creditor's domain from its name.
const creditorSites = new Map([
  ['casas bahia', ['casasbahia.com.br', 'grupocasasbahia.com.br']],
  ['geru', ['geru.com.br']],
]);
export function sitesFor(brand, sources = []) {
  const groups = new Set(creditorSites.get(normalizedName(brand)) || []);
  for (const source of sources) {
    if (!source.url?.startsWith('https://') || !source.domain || !governmentNamespace(source.domain)) continue;
    for (const line of (source.excerpt || '').split(/\n/u)) {
      if (!names(line, brand) || negative.test(line)) continue;
      const declaration = line.match(/(?:official website|site oficial|sitio web oficial|offizielle Website|官方网站|आधिकारिक वेबसाइट)[ \t]*[:：][ \t]*(?:https?:\/\/)?((?:[a-z\d-]+\.)+[a-z]{2,63})(?=\s|[.,;)]|$)/iu);
      if (declaration) groups.add(sourceGroup(new URL('https://' + declaration[1])));
    }
  }
  return [...groups];
}
const relationTerms = {
  ar: 'شركاء معتمدون تحصيل الديون', fr: 'partenaires agréés recouvrement', id: 'mitra resmi penagihan', ru: 'уполномоченные партнёры взыскание задолженности',
  'pt-BR': 'parceiros autorizados negociação cobrança', en: 'authorized partners debt collection',
  es: 'socios autorizados cobranza', de: 'autorisierte Partner Inkasso', hi: 'अधिकृत भागीदार ऋण वसूली', 'zh-CN': '授权 合作机构 催收',
};
export function partnerQuery(sender, brand, locale, scoped) {
  const sites = scoped ? sitesFor(brand) : [];
  return [sites.length ? '(' + sites.map(site => 'site:' + site).join(' OR ') + ')' : '',
    '"' + sender + '"', '"' + brand + '"', relationTerms[locale]].filter(Boolean).join(' ');
}

const relationshipWords = /parceir|parcer|autoriz|credor|credenciad|conveniad|partner|authori[sz]|creditor|inkasso|beauftrag|cobran[çz]a|合作|授权|भागीदार|अधिकृत/iu;
const negative = /\b(?:n[aã]o|nunca|not|never|no longer|no es|kein\w*|nicht|sem v[ií]nculo|fals[oa]|fake|encerrad[oa]|terminated|revoked|expired|former|alegad[oa]|supposed|alleged)\b|未经|不是|नहीं/iu;
const disavowal = /(?:n[aã]o (?:[eé]|est[aá]|tem|possui)|sem (?:qualquer )?|(?:not|never|no longer) (?:an? |our )?|no es |nicht |kein\w* )[^.!?;\n]{0,32}(?:parce|parcer|v[ií]nculo|authori[sz]|autoriz|partner)|未经授权|不是合作伙伴/iu;
const names = (quote, name) => (' ' + normalizedName(quote) + ' ').includes(' ' + normalizedName(name) + ' ');
const explicitLink = /parceria entre|parceir[oa] (?:oficial|autorizad)|credoras? (?:disponíve|parceir)|authorized (?:collection|partner)|official partner|partnership (?:between|with)|socio autorizado|合作伙伴/iu;

export function publishedEdges(brands, sender, senderHost, sources) {
  return brands.flatMap(name => {
    for (const source of sources) {
      if (source.group !== senderHost && !sitesFor(name, sources).includes(source.group)) continue;
      const sentences = (source.excerpt + '\n' + (source.pageText || '')).split(/(?<=[.!?])\s+|\n/u);
      const quote = sentences.find(line => line.length <= 450 && names(line, name) && names(line, sender) &&
        explicitLink.test(line) && !negative.test(line) && !line.includes('?'));
      if (quote) return [{ name, sourceId: source.id, quote, status: 'published' }];
    }
    return [];
  });
}

export function reviewPartners(brands, sender, senderHost, sources, reviews = []) {
  return brands.map(name => {
    const edge = { name, mentioned: true, status: 'unconfirmed', citations: [] };
    const proposals = [...(Array.isArray(reviews) ? reviews : []), ...publishedEdges([name], sender, senderHost, sources)]
      .filter(row => normalizedName(row?.name) === normalizedName(name));
    for (const proposal of proposals) {
      const source = sources.find(row => row.id === proposal.sourceId);
      const quote = proposal.quote;
      if (!source?.url.startsWith('https://') || typeof quote !== 'string' || quote.length < 12 || quote.length > 450 ||
          ![source.excerpt, source.pageText].some(text => text && matchingQuote(quote, text)) || !relationshipWords.test(quote)) continue;
      const creditor = sitesFor(name, sources).includes(source.group) && source.group !== senderHost;
      const publisher = source.group === senderHost;
      const other = creditor ? sender : name;
      if ((!creditor && !publisher) || !names(quote, other)) continue;
      const denied = proposal.status === 'denied' && disavowal.test(quote);
      if (!denied && (proposal.status !== 'published' || negative.test(quote))) continue;
      if (denied && !creditor) continue;
      const status = denied ? 'contradicted' : creditor ? 'confirmed' : 'published';
      Object.assign(edge, { status, evidenceQuote: quote, citations: [source.id], domain: creditor ? source.group : '' });
      if (creditor) break;
    }
    return edge;
  });
}
