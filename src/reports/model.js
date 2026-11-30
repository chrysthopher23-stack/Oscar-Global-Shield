import { dictionaries, formatUsage, milestones } from '../../shared/i18n.js';
import { auditFields, auditRows } from '../../shared/audit.js';
import { recommendationKeys, websiteVerdict } from '../../shared/recommendations.js';
import { domainCopy, localizedFindings, popularityCopy, reportDifferences, socialRows, universalCopy } from '../../shared/universal-copy.js';

export function makeReport(run, locale) {
  const labels = dictionaries[locale];
  const t = key => labels[key] ?? universalCopy[locale][key] ?? key;
  const clock = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'long', timeZone: 'UTC' });
  const date = at => clock.format(new Date(at));
  const line = (...pieces) => pieces.filter(Boolean).map(piece => typeof piece === 'string' ? { text: piece } : piece);
  const section = (key, rows) => ({ title: t(key), rows });
  const identity = domainCopy(run.intakeDecision, run.domainIdentity, locale);
  const sources = identity ? run.sources.map(source => ({ ...source, title: identity.source, provider: identity.source })) : run.sources;
  const sourceById = new Map(sources.map(source => [source.id, source]));
  const link = (source, text = source.title || source.domain) => ({ text, href: source.url });
  const citations = ids => (ids ?? []).flatMap(id => {
    const source = sourceById.get(id);
    return source ? [line(`${t('sources')} · `, link(source))] : [];
  });
  const findings = localizedFindings(run, locale);
  const localClaims = run.coverage === 'reviewComplete' ? [] : run.observations.claimExcerpts ?? [];
  const checks = findings.length ? findings.flatMap(row => [
    line(`${t(row.status)} · ${row.claim}`), line(row.explanation || row.evidenceQuote),
    ...(sourceById.has(row.answerSourceId) ? [line(link(sourceById.get(row.answerSourceId), sourceById.get(row.answerSourceId).url))] : []),
    ...citations(row.citations),
  ]) : localClaims.map(claim => line(`${t('unconfirmed')} · ${claim}`));
  if (findings.some(row => row.needsTranslation)) checks.unshift(line(t('otherLanguage')));
  if (localClaims.length && !findings.length && run.external) checks.push(line(t('claimPending')));
  const signals = socialRows(run, locale, t).map(({ label, excerpt }) => line(`${label} · ${excerpt}`));
  const assessment = run.universal && run.locale === locale ? run.universal : null;
  if (!assessment?.social_engineering_triggers) for (const signal of assessment?.pressure_signals ?? []) signals.push(line(signal));
  if (run.observations.actions.length) signals.push(line(`${t('requestedActions')} · ${run.observations.actions.map(t).join(', ')}`));
  const relationships = run.relationships.flatMap(row => [
    line([row.name, row.domain, t(row.status === 'confirmed' ? 'confirmedRelation' : row.status)].filter(Boolean).join(' · ')),
    ...(row.evidenceQuote ? [line(row.evidenceQuote)] : []),
    ...citations(row.citations),
  ]);
  if (run.relationships.some(row => row.citations.length)) relationships.push(line(t('publishedMeaning')));
  if (run.publisherDisclosure) {
    relationships.push(line(t('publisherAffiliation')), line(run.publisherDisclosure.quote), ...citations([run.publisherDisclosure.sourceId]));
  }
  const commercial = Object.entries(run.commercial).flatMap(([topic, row]) => [
    line(`${t(topic)} · ${t(row.answer)}`), ...(row.reason ? [line(t(row.reason))] : []), ...citations(row.citations),
  ]);
  const timeline = run.events.filter(({ provider, event }) => !provider && Object.hasOwn(milestones, event));
  const calls = auditRows(run.events, run.status);
  const differences = reportDifferences(run, locale, findings);
  const sections = [
    ...(run.imageReview ? [section('imagesRead', [line(locale === run.locale ? run.imageReview : t('otherLanguage'))])] : []),
    section('findings', checks.length ? checks : [line(t('noFindings'))]),
    ...(differences.length ? [section('contradictions', differences.flatMap(row => [
      line(row.claim), ...(row.explanation ? [line(row.explanation)] : []),
      ...(row.evidenceQuote ? [line(row.evidenceQuote)] : []), ...citations(row.citations),
    ]))] : []),
    ...(assessment?.attention_points.length ? [section('resultAttention', assessment.attention_points.map(point => line(point)))] : []),
    ...(assessment?.critical_alerts?.length ? [section('criticalAlerts', assessment.critical_alerts.map(point => line(point)))] : []),
    ...(assessment?.what_not_to_do?.length ? [section('avoidActions', assessment.what_not_to_do.map(point => line(point)))] : []),
    section('signals', signals.length ? signals : [line(t('noSignals'))]),
    section('relationshipMap', relationships.length ? relationships : [line(t('noRelations'))]),
    ...(run.registryRecords?.length ? [section('companyRegistry', run.registryRecords.flatMap(({ name, number, status, sourceId }) =>
      [line([name, number, status, 'Companies House via FileClerk'].filter(Boolean).join(' · ')), ...citations([sourceId])]))] : []),
    section('commercial', commercial),
    section('recommendations', run.universal ? [line(identity?.action || assessment?.recommended_action || t('action'))] :
      recommendationKeys(run).map(key => line(t(key)))),
    section('businessContacts', run.businessContacts?.length ? run.businessContacts.flatMap(({ kind, label, value, sourceId }) =>
      [line([t(kind), label, value].filter(Boolean).join(' · ')), ...citations([sourceId])]) :
      [line(t(run.contactCheck === false ? 'businessContactsNotChecked' : 'noBusinessContacts'))]),
    section('sources', sources.length ? sources.map(source => line(link(source), ` · ${source.domain} · ${source.provider}`)) : [line(t('noSources'))]),
    section('timelineReport', timeline.map(({ at, event }) => line(`${date(at)} · ${t(milestones[event])}`))),
  ];
  if (calls.length) sections.push(section('auditTrail', calls.flatMap(row => [
    line([date(row.entry.at), row.entry.provider, row.entry.call?.reason && t(row.entry.call.reason), t(row.status),
      ...formatUsage(row.entry.usage, locale), ...formatUsage(row.outcome === row.entry ? undefined : row.outcome?.usage, locale)].filter(Boolean).join(' · ')),
    ...auditFields(run, row).map(([label, values]) => line([t(label), ...values].join(' · '))),
  ])));
  return {
    title: `Oscar Global Shield · ${t('auditTitle')}`,
    meta: [line(`${t('case')} · ${run.id}`), line(date(run.createdAt)), line(t(`${run.kind}Report`)),
      ...(run.observations.senderDomain ? [line(`${t('senderObserved')} · ${run.observations.senderDomain}`)] : []),
      line(t(run.status === 'completed' ? run.coverage : run.status)),
      ...(run.status === 'completed' ? run.universal ? [
        line(identity?.title || [t(run.universal.risk_level), assessment?.verdict_headline === t(run.universal.risk_level) ? '' : assessment?.verdict_headline].filter(Boolean).join(' · ')),
        ...(run.universalHasModel ? [line(`${t('modelConfidence')} · ${run.universal.confidence_score}%`)] : []),
        ...(run.cacheHit ? [line(t('cache'))] : []),
      ] : [line(t(websiteVerdict(run) || (run.observations.signals.length ? 'pressure' : 'inconclusive')))] : []),
      ...(run.popularity ? [line(popularityCopy(run.popularity, locale))] : []),
      ...(run.external ? [] : [line(t('lookupWasOff'))])],
    sections,
  };
}
