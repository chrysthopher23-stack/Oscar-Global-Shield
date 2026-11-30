import { labelsFor } from './locales/index.js';

export const universalCopy = labelsFor('verdict');
export const triggerNames = labelsFor('triggers');
const domainLabels = labelsFor('domain');
const technicalCopy = labelsFor('technical');
const passwordAlerts = labelsFor('passwordAlert');
const documentLabels = labelsFor('documentRisk');

export function documentWarnings(observations, locale) {
  const { critical = [], issues = [], instructionKind } = observations?.documentRisk ?? {};
  const labels = documentLabels[locale];
  return {
    critical: critical.map(key => labels[key === 'injection' && instructionKind ? instructionKind : key]),
    attention: issues.map(issue => [labels[issue.id], issue.detail].filter(Boolean).join(' ')),
    restrictions: [...new Set(critical.map(key => labels[key === 'executive' ? 'verifyExecutive' : 'avoidCode']))],
  };
}

export function reportAssessment(run, locale) {
  if (!run.universal || run.locale === locale) return run.universal ?? null;
  const { critical, attention, restrictions } = documentWarnings(run.observations, locale);
  if (!critical.length && !attention.length) return null;
  return { risk_level: run.universal.risk_level, verdict_headline: critical[0] || attention[0],
    critical_alerts: critical, attention_points: attention, what_not_to_do: restrictions,
    recommended_action: restrictions[0] || universalCopy[locale].action };
}

export function offerTermLabel(diff, labels) {
  return [labels.checkOffer + ' (' + diff.party + ')', labels.offerMessage + ' · ' + diff.observed,
    labels.offerPublication + ' · ' + diff.published].join(' — ');
}

export function reportDifferences(run, locale, findings) {
  const labels = universalCopy[locale];
  const rows = findings.filter(row => ['contradicted', 'omitted'].includes(row.status));
  for (const claim of documentWarnings(run.observations, locale).attention) rows.push({ claim, citations: [] });
  for (const diff of run.discrepancies ?? []) {
    const claim = diff.kind === 'offerTerms' ? offerTermLabel(diff, labels) : diff.kind === 'address' ? labels.addressDiff : locale === run.locale ? diff.claim : '';
    if (claim) rows.push({ claim, explanation: labels.inMessage + ' · ' + diff.observed,
      evidenceQuote: diff.published, citations: [diff.sourceId] });
  }
  if (run.discrepancies === undefined) {
    const points = run.universal?.attention_points || [];
    const address = run.businessContacts?.find(row => row.kind === 'businessAddress' &&
      points.includes(universalCopy[run.locale]?.compareAddress + ' · ' + row.value) && run.sources.some(s => s.id === row.sourceId));
    if (address) {
      const mismatch = points.find(point => !/compare|comparar|verifi(?:que|car)|confira|whether|check if|não (?:difere|diverge)|does not differ|no difiere|nicht unterschiedlich|并无差异/iu.test(point) &&
        /endere[çc]o|address|direcci[oó]n|adresse|पता|पते|地址/iu.test(point) &&
        /\bdifere\b|\bdiverge\b|diferent|\bdiffers?\b|different|does not match|distint|abweich|unterschiedlich|अलग|不一致|不同/iu.test(point));
      // A comparison prompt alone does not establish a discrepancy.
      if (mismatch) rows.push({ claim: locale === run.locale ? mismatch : labels.addressDiff,
        evidenceQuote: address.value, citations: [address.sourceId] });
    }
  }
  return rows;
}

export function domainCopy(kind, identity, locale) {
  if (!identity) return null;
  const [government, governmentAction, learned, learnedAction, verifiedOn] = domainLabels[locale];
  const { knownOfficial, knownOfficialAction } = universalCopy[locale];
  if (kind === 'official') return { title: `${knownOfficial} · ${identity.host}`, source: knownOfficial, action: knownOfficialAction };
  if (kind === 'government') return { title: `${government} · .${identity.suffix}`, source: government, action: governmentAction, note: identity.host };
  if (kind === 'learned') {
    const date = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' }).format(identity.verifiedAt);
    return { title: `${learned} · ${identity.host}`, source: learned, action: learnedAction, note: `${verifiedOn} · ${date}` };
  }
  return null;
}

export function popularityCopy(popularity, locale) {
  if (!popularity) return '';
  const [, , , , , rank, scope] = domainLabels[locale];
  return `${rank} · ${new Intl.NumberFormat(locale).format(popularity.rank)}. ${scope}`;
}

export function localizedFindings(run, locale) {
  const identity = domainCopy(run.intakeDecision, run.domainIdentity, locale);
  if (identity) return run.findings.map(row => ({ ...row, claim: identity.title, explanation: identity.note }));
  if (locale === run.locale) return run.findings;
  const base = universalCopy[run.locale];
  const target = universalCopy[locale];
  const templates = new Map();
  function template(key, suffix = '') {
    templates.set(base[key] + suffix, target[key] + suffix);
  }
  for (const row of run.relationships ?? []) {
    if (run.relationshipSubject && ['published', 'confirmed'].includes(row.status)) {
      template(row.status === 'published' ? 'platformPublication' : 'creditorAuthorization',
        ' ' + row.name + ' (' + run.relationshipSubject + ')');
    }
  }
  for (const row of run.technical ?? []) {
    if (row.kind === 'rdap') template('rdap', ' · ' + row.registeredDomain);
  }
  template('threat');
  template('contactDestination');
  return run.findings.map((row, index) => {
    const claim = templates.get(row.claim);
    const technicalValue = run.technical?.some(entry => entry.sourceId && row.citations?.includes(entry.sourceId) &&
      [entry.domain, entry.registeredAt].includes(row.explanation));
    if (claim && (!row.explanation || technicalValue)) return { ...row, claim };
    const saved = run.translations?.[locale]?.[index];
    if (saved?.claim?.trim() && (!row.explanation || saved.explanation?.trim())) {
      return { ...row, claim: saved.claim, explanation: saved.explanation };
    }
    return { ...row, needsTranslation: true };
  });
}

export function socialRows(run, locale, translate) {
  const verified = run.universal?.social_engineering_triggers;
  if (Array.isArray(verified)) return verified.map(({ trigger, evidence_quote }) => ({
    label: triggerNames[locale]?.[triggerNames[run.locale]?.indexOf(trigger)] ?? trigger,
    excerpt: evidence_quote,
  }));
  return run.observations.signals.map(({ type, excerpt }) => ({ label: translate(type), excerpt }));
}

export function localCriticalText(locale, otp, domains, password = false) {
  const [code, domain] = technicalCopy[locale];
  return [...(otp ? [code] : []), ...(password ? [passwordAlerts[locale]] : []), ...domains.map(row => domain.replace(/\{(host|brand|root)\}/gu, (_, key) => row[key]))];
}
