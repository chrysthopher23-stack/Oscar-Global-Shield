const registrationTerms = {
  BR: 'CNPJ razão social', GB: 'Companies House company number', US: 'Secretary of State business entity ID',
  CA: 'corporation number business registry', AU: 'ABN ACN', NZ: 'NZBN Companies Register', AT: 'Firmenbuchnummer FN',
  DE: 'Handelsregister HRB HRA', CH: 'UID Handelsregister IDE', FR: 'SIREN RCS', PT: 'NIPC registo comercial',
  ES: 'NIF Registro Mercantil', NL: 'KVK Handelsregister', JP: '法人番号 会社概要', CN: '统一社会信用代码 企业登记',
  IN: 'CIN MCA', SG: 'UEN ACRA', KR: '사업자등록번호 법인등록번호', RU: 'ОГРН ЕГРЮЛ',
  MX: 'folio mercantil Registro Público de Comercio', CL: 'RUT Registro de Empresas y Sociedades',
  IT: 'Registro Imprese REA', BE: 'BCE KBO ondernemingsnummer', FI: 'Y-tunnus yritysrekisteri',
  IE: 'CRO company number', SE: 'organisationsnummer Bolagsverket', NO: 'organisasjonsnummer Brønnøysundregistrene',
  DK: 'CVR-nummer', PL: 'KRS rejestr przedsiębiorców', ZA: 'CIPC registration number',
};

export function registryTerm(market, host, fallback) {
  const tld = host?.match(/\.([a-z]{2})$/iu)?.[1]?.toUpperCase();
  return registrationTerms[market || (tld === 'UK' ? 'GB' : tld)] || fallback;
}

export const registrationTag = /\b(?:CNPJ|company (?:registration )?(?:no\.?|number)|corporate number|registration number|registered (?:number|no\.?)|entity (?:ID|number)|business number|Handelsregisternummer|Handelsregister|HR[AB]|Firmenbuch(?:nummer)?|SIREN|SIRET|ABN|ACN|NZBN|NIPC|NIF|KVK(?:-nummer)?|UEN|CIN|REA|KRS|RUT|CVR(?:-nummer)?|Y-tunnus|organisationsnummer|organisasjonsnummer|folio mercantil|(?:(?:n[uú]mero de )?registro (?:empresarial|mercantil)))\b|法人番号|统一社会信用代码|사업자등록번호|법인등록번호|ОГРН/iu;

// Read only a value next to a published registry label. A phone, postcode
// or number elsewhere in the page is not a registration.
const labelledNumber = /^(?:\s*(?:[:=|–-]|\*{1,3}))*\s*((?:CHE[- ]?)?\d{3}\.\d{3}\.\d{3}|\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}|(?:HR[AB]\s*)?\d{8}[/-]\d{4}|(?:[A-Z]{1,4}[ -]?)?\d(?:[ -]?\d){3,17}[A-Z]{0,4}|[A-Z\d]{8,21})(?![\p{L}\d])/iu;

export function labelledRegistrations(line) {
  const tags = new RegExp(registrationTag.source, 'giu');
  return [...line.matchAll(tags)].flatMap(match => {
    const tail = line.slice(match.index + match[0].length);
    const [, value] = (/^cnpj$/iu.test(match[0]) ? tail.replace(/^\s+(?:sob\s+)?(?:o\s+)?n[º°o.]\.?\s*/iu, '') : tail).match(labelledNumber) ?? [];
    if (!value || !/\d/u.test(value)) return [];
    return [{ label: match[0], value: /^(?:HR[AB])$/iu.test(match[0]) ? `${match[0]} ${value}` : value, raw: value }];
  });
}
