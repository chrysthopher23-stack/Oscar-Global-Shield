import { isServiceDestination } from './analysis.js';
import { labelledRegistrations, registrationTag, registryTerm } from './company-registry.js';
import { normalizedName, publicSearchTerm, redact, safeWebUrl } from './safety.js';

import { publishers } from './regions/publishers.js';

const tracking = /\b(?:track(?:er|ing)?|rastrea\p{L}*|rastreio|rastreo|seguimiento|sendungsverfolgung)\b|تتبع|отслежива|suivi (?:de |du |des )?colis|lacak|pelacakan|追跡|物流查询|ट्रैकिंग/iu;
const contact = /\b(?:contacts?|contato|contacto|atendimento|support|supporto|soporte|kundendienst|kontakt|service client|customer service|kuwasiliana|helpline|hotline|telefone|tel[eé]fono|téléphone|phone|telefon)\b|دعم العملاء|خدمة العملاء|اتصل|контакт|телефон|kontak|layanan pelanggan|お問い合わせ|客服|联系方式|हेल्पलाइन/iu;
const directory = /(?:supervis|regulad|regulat|fiscali|aufsicht|监管).{0,65}(?:banc|bank|licen|financ)|(?:banc|bank).{0,65}(?:supervis|regulad|regulat|aufsicht)|listado oficial/iu;
const relationship = /dochteronderneming|rechtspersoon|subsidi[aá]r|parent company|holding company|filiale|tochtergesellschaft|母公司|子公司/iu;
const officialSite = /official (?:website|site)|(?:site|sítio|sitio|portal) (?:web )?oficial|site officiel|offizielle (?:website|webseite)|الموقع الرسمي|situs resmi|официальный сайт|公式サイト|官方网站/iu;
const requests = /[?？¿؟]|(?:^|[.!\n]\s*)(?:please |por favor,? )?(?:give|show|find|verify|locate|provide|look up|send me|dame|busque|procure|verifique|confirme|donnez|indique|geef|zeige|trouver)\b|教えて|请问/imu;
const phone = /helpline|hotline|phone|téléphone|telefone|teléfono|telefon|電話|电话|फ़ोन/iu;
const terms = { tracking: 'official parcel tracking tool', contact: 'official contact customer service', directory: 'official regulator register supervised institutions', site: 'official website' };
const names = { ar: ['أداة التتبع الرسمية','صفحة التواصل الرسمية','دليل الجهة الرقابية الرسمي','الموقع الرسمي'], fr: ['Suivi officiel','Page de contact officielle','Registre officiel du régulateur','Site officiel'], id: ['Pelacak resmi','Halaman kontak resmi','Daftar resmi regulator','Situs resmi'], ru: ['Официальное отслеживание','Официальная страница контактов','Официальный реестр регулятора','Официальный сайт'], 'pt-BR': ['Rastreador oficial','Atendimento oficial','Lista oficial do regulador','Site oficial'], en: ['Official tracker','Official contact page','Official regulator directory','Official website'], es: ['Rastreador oficial','Contacto oficial','Listado oficial del regulador','Sitio oficial'], de: ['Offizielle Sendungsverfolgung','Offizielle Kontaktseite','Offizielles Aufsichtsregister','Offizielle Website'], hi: ['आधिकारिक ट्रैकर','आधिकारिक संपर्क पृष्ठ','नियामक की आधिकारिक सूची','आधिकारिक वेबसाइट'], 'zh-CN':['官方追踪入口','官方联系页面','监管机构官方名录','官方网站'] };
const scopes = { GB: 'find-and-update.company-information.service.gov.uk', FR: 'annuaire-entreprises.data.gouv.fr', NL: 'kvk.nl' };

export function officialLookup(input, target) {
  // Extract intent from the request, never search for a pasted footer, recipient or attachment contents.
  const lines = input.content.trim().split(/\r?\n/u);
  const raw = lines.filter(line => requests.test(line)).join(' ') || (lines.length === 1 ? lines[0] : '');
  const text = redact(raw).replace(/\[(?:email|ID|key|URL)\]/giu, ' ');
  if (!text || (!requests.test(text) && (text.length > 130 || !(officialSite.test(text) || registrationTag.test(text) || /\bofficial|oficial|公式/iu.test(text))))) return null;
  const service = tracking.test(text) ? 'tracking' : directory.test(text) || /\b(?:regulator|regulador|regulatory agency|organisme de réglementation|aufsichtsbehörde)\b/iu.test(text) ? 'directory' : contact.test(text) || /\b(?:canal|canais|channel)\s+(?:de atendimento|ofici(?:al|ais))\b/iu.test(text) ? 'contact' : officialSite.test(text) ? 'site' : '';
  const corporate = relationship.test(text) ? 'relationship' : registrationTag.test(text) || /companies house|registre mercantil|registered office/iu.test(text) ? 'registry' : '';
  if (!service && !corporate) return null;
  const known = publishers.find(([pattern]) => pattern.test(text) && (!input.subject || pattern.test(input.subject)));
  const bankList = service === 'directory' && /banc|bank/iu.test(text);
  const chile = bankList && (input.market === 'CL' || /\bChile\b/iu.test(text));
  const market = input.market || (/companies house/iu.test(text) ? 'GB' : /SIREN|SIRET/iu.test(text) ? 'FR' : /KVK|dochteronderneming/iu.test(text) ? 'NL' : '');
  const name = publicSearchTerm(redact(input.subject || known?.[1] || target.organization || target.link?.hostname || ''));
  const issuer = known?.[2] || (chile ? 'cmfchile.cl' : '');
  const scope = corporate === 'registry' ? scopes[market] : '';
  const number = corporate === 'registry' ? labelledRegistrations(raw)[0]?.value || '' : '';
  const parties = corporate === 'relationship' ? [...text.matchAll(/\b([\p{Lu}][\p{L}&-]+(?:\s+[\p{Lu}][\p{L}&-]+){0,3})\s+(?:N\.V\.|B\.V\.|PLC|Ltd\b|AG\b|S\.A\.)/gu)].map(m=>m[1].replace(/^(?:Is|Are|Does) /u,'')) : [];
  const sector = bankList ? 'banks' : service === 'directory' && text.match(/insurance|segur(?:os|adoras)|pensions?|telecom(?:munications)?|financial advisers/iu)?.[0];
  const subject = parties.length ? [...new Set(parties)].join(' ') : name || sector || '';
  const serviceTerms = service === 'directory' && chile ? 'bancos fiscalizados listado' : service === 'contact' && issuer === 'japanpost.jp' ? 'お問い合わせ お客様サービス相談センター' : terms[service] || '';
  const legalTerms = corporate === 'relationship' ? 'subsidiary parent company annual report' : corporate ? registryTerm(market, issuer, 'official company register') + (market === 'FR' ? ' siège social mentions légales' : ' registered status') : '';
  const serviceGoal = [serviceTerms, phone.test(text) ? 'helpline phone number' : '', /who runs|who operates/iu.test(text) ? 'operators partners' : ''].filter(Boolean).join(' ');
  return { type: corporate ? 'BUSCA_REGISTRO_EMPRESARIAL' : 'BUSCA_CANAL_OFICIAL', service, corporate, name: subject,
    market, number, issuer, scope, parties, serviceGoal, legalTerms, request: text, wantsPhone: phone.test(text),
    label: names[input.locale]?.[Object.keys(terms).indexOf(service)] };
}

export function lookupQuery(plan, registryFallback = false) {
  if (!plan.name && !plan.number) return '';
  const domain = registryFallback ? plan.scope || plan.issuer : plan.issuer;
  const terms = registryFallback ? plan.legalTerms : plan.serviceGoal;
  return [domain && 'site:' + domain, registryFallback && plan.number, plan.name, terms, !domain && plan.market].filter(Boolean).join(' ').slice(0, 320);
}

export function issuerPage(plan, source) {
  return Boolean(plan?.issuer && source.url.startsWith('https://') &&
    (source.domain === plan.issuer || source.domain.endsWith('.' + plan.issuer)) && ['Keenable','Solari'].includes(source.provider));
}

export function servicePage(plan, source) {
  if (!plan?.service || !source.excerpt || !issuerPage(plan, source)) return false;
  const url = safeWebUrl(source.url);
  if (!url) return false;
  if (plan.service === 'site') return url.pathname === '/';
  if (plan.service === 'directory') return /bancos fiscalizados|bancos supervisados|supervised banks/iu.test(source.title) ||
    /^bancos$/iu.test(source.title.trim()) && (/bancos establecidos en chile/iu.test(source.excerpt) || (source.excerpt.match(/Código SBIF/giu) ?? []).length >= 2);
  if (plan.service === 'tracking')
    return !/^(?:help|support)\./iu.test(url.hostname) && !/(?:guide|using-|features|scam|faq|help|news|policy|support|alerts|how-to|eparcel|tracking-service)/iu.test(url.pathname) &&
      /\/(?:track(?:ing)?|track-a-parcel|track-your-(?:item|parcel)|parceltrack|track-and-trace|front\.Tracking\d+\.postal)(?:\/search)?\/?$/iu.test(url.pathname);
  return (isServiceDestination(url, 'contact') || /contacter|helpline|nous-contacter/iu.test(url.pathname)) && !/scam-alert|press-release|\/news\/|\/contenu\/|how.to|get.help|\/article\//iu.test(url.pathname);
}

// Consider only destinations actually linked by the institution, including relative links in fetched pages.
export function publishedDestination(plan, sources) {
  if (!plan?.issuer || !plan.service) return null;
  for (const parent of sources.filter(row => issuerPage(plan,row))) {
    for (const link of parent.publicLinks ?? []) {
      if (/login|sign in|download|business account/iu.test(link.label)) continue;
      const url = safeWebUrl(link.url);
      if (!url) continue;
      const candidate = { url: url.href, title: link.label, excerpt: link.label, group: parent.group, domain: url.hostname, provider: parent.provider };
      if (!servicePage(plan,candidate)) continue;
      const existing = sources.find(row => row.url === candidate.url);
      if (existing) return existing;
      const source = { ...candidate, id: 'S' + (sources.length + 1), publishedService: { sourceId: parent.id, service: plan.service, label: link.label } };
      sources.push(source);
      return source;
    }
  }
  return null;
}

export function ownershipFinding(plan, sources, locale) {
  if (plan?.corporate !== 'relationship' || plan.parties.length !== 2) return null;
  const labels = { ar: 'شركة تابعة وردت في التقرير', fr: 'Filiale identifiée dans le rapport', id: 'Anak perusahaan yang tercantum dalam laporan', ru: 'Дочерняя компания по данным отчёта', en: 'Subsidiary identified in the report', 'pt-BR': 'Subsidiária identificada no relatório', es: 'Filial identificada en el informe', de: 'Im Bericht genannte Tochtergesellschaft', hi: 'रिपोर्ट में पहचानी गई सहायक कंपनी', 'zh-CN': '报告中列出的子公司' };
  for (const source of sources.filter(row => issuerPage(plan,row) && /annual report|jaarverslag|geschäftsbericht/iu.test(row.title))) {
    for (const parent of plan.parties) {
      const child = plan.parties.find(name => name !== parent);
      if (!child) continue;
      const escape = value => value.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
      const statement = new RegExp(escape(parent) + "(?:\\s+(?:N\\.V\\.|PLC|AG|Ltd))?[’']s\\s+(?:primary |main |banking |wholly.owned )*subsidiary is\\s+" + escape(child) + "(?:\\s+N\\.V\\.)?(?![\\p{L}\\d])", 'iu');
      const quote = source.excerpt.match(statement)?.[0];
      if (quote) return { claim: labels[locale] + ' · ' + child + ' (' + parent + ')', status: 'confirmed', explanation: '', evidenceQuote: quote, citations: [source.id] };
    }
  }
  return null;
}

export function officialRegistryRecord(plan, sources) {
  if (!plan?.scope || !plan.name || plan.corporate !== 'registry') return null;
  const name = normalizedName(plan.name);
  for (const source of sources) {
    if (source.domain !== plan.scope || !source.url.startsWith('https://') || !source.excerpt) continue;
    const path = new URL(source.url).pathname;
    let number;
    if (plan.market === 'FR') {
      const match = /^\/entreprise\/(.+)-(\d{9})\/?$/u.exec(path);
      if (match && normalizedName(match[1]) === name && normalizedName(source.excerpt).includes(' ' + name + ' ')) number = match[2];
    } else if (plan.market === 'GB' && normalizedName(source.title).startsWith(name + ' ')) {
      number = /^\/company\/([A-Z]{2}\d{6}|\d{8})\/?$/u.exec(path)?.[1];
    }
    if (!number || plan.number && number !== plan.number.replace(/\s+/gu,'')) continue;
    const status = plan.market === 'GB' ? source.excerpt.match(/company status\W+(active|dissolved|liquidation)\b/iu)?.[1] : '';
    return { name: plan.name, number, status: status || '', url: source.url, sourceId: source.id };
  }
  return null;
}

export function bestDestination(plan, sources) {
  const candidates = sources.filter(row => servicePage(plan,row));
  return candidates.find(row => row.domain.replace(/^www\./iu,'') === plan.issuer) || candidates[0] || publishedDestination(plan,sources);
}

export function exactRegistryRecord(plan, records) {
  return Boolean(plan?.corporate === 'registry' && records.some(row => row.status && (!plan.number || row.number === plan.number) &&
    (!plan.name || normalizedName(row.name) === normalizedName(plan.name))));
}
