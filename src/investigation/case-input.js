import { isPersonalHost, senderName } from '../corporate-mail.js';
import { publicLawReference } from '../checklist.js';
import { publicSearchTerm, redact, safeWebUrl, sourceGroup } from '../safety.js';
import { corporateSuffix, firstPublicLink, namedCompanyIn } from '../soteria-routing.js';

const patternIds = ['pressure', 'payment', 'domain', 'newDomain', 'threat'];
export const sensitiveDemand = /\b(?:otp|2fa|seed phrase|gift cards?|wire transfer|pix|cryptocurrenc\w*|c[oó]digo de verifica[cç][aã]o|frase de recupera[cç][aã]o|senha|password|passwort|contrase[nñ]a|pague|pay now|taxa antecipada|upfront fee|[uü]berweis\w*)\b|验证码|助记词|密码|转账|भुगतान|पासवर्ड/iu;
export const impersonation = /\b(?:bank|banco|banking|gov(?:ernment)?|governo|gobierno|receita federal|pol[ií]cia|police|official|oficial)\b|政府|银行|बैंक|सरकार/iu;
export const complex = /(?:\beval\s*\(|\bfromCharCode\s*\(|\batob\s*\(|\b(?:base64|obfuscat\w*|obfusca\w*|contrato financeiro|financial contract|business email compromise|beneficiary change|troca de benefici[aá]rio)\b)/iu;
export const reservedHost = /\.(?:example|invalid|test|localhost)$/iu;
export const contactPage = /contact|support|service|atendimento|contato|sac|impressum|お問い合わせ|連絡|客户服务|客服/iu;
export const officialPage = /about|official|institutional|institution|sobre|qu[eé]m|corporate|brands|marcas|empresa|company|会社概要|企業情報/iu;
const publicMailboxDomain = /\b(?:contato|contacto?|atendimento|sac|suporte|support|service|office|info|help|kontakt)@[a-z\d.-]+\.[a-z]{2,63}\b/giu;
export const institutionalContactPath = /^\/(?:$|(?:contact(?:-us)?|contato|atendimento|support|help|about(?:-us)?|sobre|impressum|termos(?:-de-uso)?|terms(?:-of-use)?|privacidade|privacy|legal)(?:\/|$))/iu;
export const contactTerms = {
  ar: 'قنوات التواصل الرسمية هاتف خدمة العملاء واتساب بريد إلكتروني العنوان سجل تجاري',
  fr: 'coordonnées officielles service client téléphone WhatsApp courriel siège immatriculation',
  id: 'kontak resmi layanan pelanggan telepon WhatsApp email alamat registrasi perusahaan',
  ru: 'официальные контакты поддержка телефон WhatsApp электронная почта юридический адрес регистрация',
  'pt-BR': 'contato telefone SAC WhatsApp e-mail endereço sede CNPJ termos de uso',
  en: 'contact customer service phone WhatsApp email registered address company registration',
  es: 'contacto atención teléfono WhatsApp correo domicilio registro empresarial',
  de: 'Kontakt Kundendienst Telefon WhatsApp E-Mail Anschrift Impressum Handelsregister',
  hi: 'आधिकारिक संपर्क फ़ोन WhatsApp ईमेल कार्यालय का पता कंपनी पंजीकरण',
  'zh-CN': '官方联系方式 客服电话 WhatsApp 邮箱 公司地址 企业登记',
};
export function publicAddress(value) {
  if (!/^https?:\/\//iu.test(value)) return null;
  const url = safeWebUrl(value);
  return url && !reservedHost.test(url.hostname) ? url : null;
}

export function threatAddress(url) {
  const path = url.pathname;
  // Paths with apparent tracking tokens or identifiers get an origin-only check.
  return path.length <= 120 && !/%|@|\d{5,}|[a-z\d_-]{24,}/iu.test(path) ? url.href : `${url.origin}/`;
}

export function cleanText(value, limit = 480) {
  return typeof value === 'string' ? redact(value).replace(/(\b(?:otp|2fa|verification code|c[oó]digo de verifica[cç][aã]o)\s*[:=]?\s*)\d{4,8}\b/giu, '$1[ID]')
    .replace(/[\p{Cc}\u202a-\u202e\u2066-\u2069]+/gu, ' ').trim().slice(0, limit) : '';
}

export function validateMemory(facts) {
  if (!Array.isArray(facts)) return [];
  return [...new Set(facts.filter(fact => typeof fact === 'string' && patternIds.includes(fact)))];
}

export function publicTarget(input, text, observations) {
  const raw = input.content.trim();
  const direct = raw.length < 300 && !/\s/u.test(raw) && (observations.siteHost || input.kind === 'link');
  const link = firstPublicLink(text.replace(/[\p{L}\p{N}._%+-]+@[\p{L}\p{N}.-]+\.[\p{L}]{2,}/gu, ''));
  const explicit = input.subject || (input.kind === 'company' && /^[\p{L}\p{N} .&'’-]{2,100}$/u.test(raw) ? publicSearchTerm(raw) : '');
  const displayName = text.match(/^(?:From|De|Remetente|Von)\s*:\s*([^<>@\r\n]{2,90})\s*</imu)?.[1]?.trim();
  const namedCompany = publicSearchTerm(redact(displayName && corporateSuffix.test(displayName) ? displayName : namedCompanyIn(text)));
  const roles = new Set([...text.matchAll(publicMailboxDomain)].map(([mail]) => sourceGroup(new URL(`https://${mail.split('@')[1]}`))));
  const contactGroup = observations.senderDomain ? sourceGroup(new URL(`https://${observations.senderDomain}`)) :
    roles.size === 1 ? [...roles][0] : '';
  return { link, direct, organization: explicit || namedCompany || (observations.senderDomain && contactGroup && !isPersonalHost(contactGroup)
    ? senderName(contactGroup, text) : observations.companyMentions[0]) || '',
    explicitIdentity: Boolean(explicit || namedCompany),
    contactGroup: contactGroup && !isPersonalHost(contactGroup) && !reservedHost.test(contactGroup) ? contactGroup : '' };
}
export function publicDescription(input, text, target, observations) {
  const law = publicLawReference(redact(text));
  const host = target.link?.hostname;
  const domainResearch = !observations.senderDomain && host && (target.direct || observations.siteHost);
  if (domainResearch) return `"${host}" ${input.subject} official website official owner`.trim();
  if (law) return `${publicSearchTerm(law)} official publication`;
  const label = target.organization;
  if (label) {
    const terms = { 'pt-BR': 'site oficial contato telefone e-mail endereço registro', en: 'official website contact phone email address registration',
      es: 'sitio oficial contacto teléfono correo domicilio registro', de: 'offizielle Website Kontakt Telefon E-Mail Anschrift Register',
      ar: contactTerms.ar, fr: contactTerms.fr, id: contactTerms.id, ru: contactTerms.ru,
      hi: 'आधिकारिक वेबसाइट संपर्क फ़ोन ईमेल पता पंजीकरण', 'zh-CN': '官方网站 联系电话 邮箱 地址 企业登记' };
    return [label, terms[input.locale]].join(' ');
  }
  if (host && !sensitiveDemand.test(text)) return `"${host}" official operator security notices`;
  if (observations.question && !observations.senderDomain && !sensitiveDemand.test(text) && !host) {
    const question = redact(input.content);
    if (!/\[(?:ID|email|key|URL)\]/u.test(question)) return publicSearchTerm(question);
  }
  return '';
}
