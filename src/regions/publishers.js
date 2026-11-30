// These scopes identify publishers, never a verified answer or service URL.
export const publishers = [
  [/\bAustralia Post\b|\bauspost\.com\.au\b/iu, 'Australia Post', 'auspost.com.au'],
  [/\bNZ Post\b|\bNew Zealand Post\b|\bnzpost\.co\.nz\b/iu, 'NZ Post', 'nzpost.co.nz'],
  [/日本郵便|日本郵政|\bJapan Post\b|\bjapanpost\.jp\b/iu, '日本郵便', 'japanpost.jp'],
  [/\bKenya Revenue Authority\b|\bKRA\b/u, 'Kenya Revenue Authority', 'kra.go.ke'],
  [/\bScamShield\b/iu, 'ScamShield Singapore', 'scamshield.gov.sg'],
  [/\bLa Poste\b|\blaposte\.fr\b/iu, 'La Poste', 'laposte.fr'],
  [/\bING (?:Bank|Groep|Group)\b/u, 'ING', 'ing.com'],
];
