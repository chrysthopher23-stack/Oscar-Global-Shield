import { addEvent } from '../investigation-events.js';
import { isPublicRuleSource, matchingQuote } from '../analysis.js';
import { reviewPartners } from '../corporate-mail.js';
import { compareSenderOffice } from '../business.js';
import { bestDestination, ownershipFinding, exactRegistryRecord } from '../official-lookup.js';
import { normalizedName } from '../safety.js';
import { comparableOfferQuotes, compareOfferTerms, completeCollectionTriggers } from './payment-notice.js';
import { localCriticalText, triggerNames, offerTermLabel } from '../../shared/universal-copy.js';
import { levels } from './assessment-schema.js';
import { impersonation, contactPage, cleanText } from './case-input.js';

function supportedFindings(output, sources, legalCase) {
  return (output?.confirmed_facts ?? []).slice(0, 8).flatMap(entry => {
    const match = /^(.{1,480}?)\s*\[(S\d+)\]\s*«([\s\S]{12,300})»[.。]?\s*$/u.exec(entry);
    if (!match) return [];
    const [, statement, id, quote] = match;
    const source = sources.find(row => row.id === id);
    if (!source || ![source.excerpt, source.pageText, source.contactExcerpt].some(text => text && matchingQuote(quote, text))) return [];
    const claim = cleanText(statement, 260);
    const legalClaim = legalCase && /\b(?:lei|law|ley|gesetz|legislation|remiss[aã]o|perd[aã]o|anistia|debts? (?:forgiveness|relief))\b|法律|कानून/iu.test(claim);
    if (legalClaim && !isPublicRuleSource(source.domain)) return [];
    return claim ? [{ claim, explanation: '', evidenceQuote: cleanText(quote, 300), status: 'confirmed', citations: [id] }] : [];
  });
}
export function publishFindings(run, input, intake, research, assessment, review) {
  const { labels, text, observations, target, intent, businessMail, law, demand, deceptiveDomains } = intake;
  const { attempted, creditorNames, registryEvidence } = research;
  const { highRisk, listed, age, patterns, minimum, publisher } = assessment;
  const { output, triggerEvidence, escalated } = review;
  const findings = supportedFindings(output, run.sources, Boolean(law));
  if (businessMail && creditorNames.length) {
    run.relationships = reviewPartners(creditorNames, target.organization, target.contactGroup, run.sources, output?.corporate_relationships);
    for (const relation of run.relationships) {
      // A mention or a sender's claim cannot independently validate the creditor's authorization.
      const touches = claim => normalizedName(claim).includes(normalizedName(relation.name));
      for (let i = findings.length - 1; i >= 0; i--) {
        if (touches(findings[i].claim) && /parce|autoriz|partner|collect|cobran|credor|negoci|合作|भागीदार/iu.test(findings[i].claim) &&
            (relation.status !== 'confirmed' || !relation.citations.includes(findings[i].citations[0]))) findings.splice(i, 1);
      }
      if (relation.citations.length && !findings.some(row => touches(row.claim) && row.citations.includes(relation.citations[0]))) {
        const statement = relation.status === 'published' ? labels.platformPublication + ' ' + relation.name + ' (' + target.organization + ')' :
          relation.status === 'confirmed' ? labels.creditorAuthorization + ' ' + target.organization + ' (' + relation.name + ')' :
          target.organization + ' ↔ ' + relation.name;
        findings.push({ claim: statement, status: relation.status === 'published' ? 'confirmed' : relation.status,
          explanation: '', evidenceQuote: relation.evidenceQuote, citations: relation.citations });
      }
    }
    if (run.relationships.some(row => row.citations.length)) addEvent(run, 'relationshipsReviewed');
  }
  if (registryEvidence && !findings.some(row => row.claim.replace(/\s+/gu,'').includes(registryEvidence.number))) {
    findings.push({ claim: `${intent.market === 'FR' ? 'SIREN' : 'Companies House'} · ${registryEvidence.name} · ${registryEvidence.number}`,
      explanation: registryEvidence.status, status: 'confirmed', citations: [registryEvidence.sourceId] });
  }
  const ownership = ownershipFinding(intent,run.sources,input.locale);
  if (ownership && !findings.some(row => row.citations.includes(ownership.citations[0]) && intent.parties.every(party => row.claim.includes(party)))) findings.push(ownership);
  const destination = bestDestination(intent,run.sources);
  if (destination) findings.push({ claim: intent.label, explanation: '', status: 'confirmed', answerSourceId: destination.id,
    citations: [...new Set([destination.publishedService?.sourceId, destination.id].filter(Boolean))] });
  const askedForContacts = Boolean(!destination && publisher && contactPage.test(input.content));
  const contactDestination = askedForContacts && run.sources.find(row => row.group === publisher.group &&
    row.url.startsWith('https://') && /\/[^?#]*(?:contact-us|contacts?|atendimento|contato|kundendienst|support|tel[_./-])/iu.test(new URL(row.url).pathname) &&
    (row.contactExcerpt || row.pageText));
  if (contactDestination) findings.push({ claim: labels.contactDestination, explanation: '', status: 'confirmed',
    answerSourceId: contactDestination.id, citations: [contactDestination.id] });
  if (age) findings.push({ claim: `${labels.rdap} · ${age.registeredDomain}`, explanation: age.registeredAt, status: 'confirmed', citations: [age.sourceId] });
  if (listed) findings.push({ claim: labels.threat, explanation: listed.domain, status: 'confirmed', citations: [listed.sourceId] });
  const unsupported = (output?.confirmed_facts?.length ?? 0) > findings.filter(row => !row.answerSourceId && row.citations.some(id =>
    run.sources.some(source => source.id === id && !['rdap', 'threatProvider'].includes(source.group)))).length;
  const confidence = output ? output.confidence_score : null;
  const status = output?.risk_level === 'SAFE' && (intake.paymentNotice || !findings.some(row => run.sources.some(source =>
    row.citations.includes(source.id) && !['rdap', 'threatProvider'].includes(source.group)))) ? 'LOW' : output?.risk_level ?? minimum;
  const localTriggerIndex = { urgency: 0, loss: 1, scarcity: 3, reward: 7 };
  const proposals = output?.social_engineering_triggers ?? (intake.paymentNotice ? observations.signals.map(row => ({
    trigger: triggerNames[input.locale][localTriggerIndex[row.type]], evidence_quote: row.excerpt,
  })) : []);
  const quotedTriggers = proposals.filter(({ trigger, evidence_quote: quote }, index, rows) =>
    triggerNames[input.locale].includes(trigger) && quote.trim().length >= 3 && quote.length <= 480 && quote === quote.trim() &&
    text.includes(quote) && triggerEvidence.includes(quote) &&
    rows.findIndex(row => row.trigger === trigger && row.evidence_quote === quote) === index);
  if (intake.paymentNotice) completeCollectionTriggers(quotedTriggers, triggerEvidence, text, input.locale);
  const hasCollectionPressure = intake.paymentNotice && quotedTriggers.some(row => row.trigger === triggerNames[input.locale][1]) &&
    quotedTriggers.some(row => row.trigger === triggerNames[input.locale][0]);
  const floor = hasCollectionPressure && minimum === 'LOW' ? 'MEDIUM' : minimum;
  const documentWarning = intake.warnings.critical.length > 0 || intake.warnings.attention.length > 0;
  const risk = (documentWarning || patterns.length || hasCollectionPressure) && levels.indexOf(floor) > levels.indexOf(status) ? floor : status;
  const riskList = (local, model) => [...new Set([...local, ...(model ?? []).map(value => cleanText(value)).filter(Boolean)])].slice(0, 8);
  const critical = risk === 'HIGH' ? riskList([
    ...intake.warnings.critical,
    ...localCriticalText(input.locale, observations.otpRequest, deceptiveDomains, observations.passwordRequest &&
      !output?.critical_alerts?.some(alert => /password|senha|contraseña|passwort|mot de passe|kata sandi|парол|كلمة المرور|पासवर्ड|密码/iu.test(alert))),
    ...(listed ? [labels.threat] : []),
    ...(highRisk && age?.ageDays < 60 && (impersonation.test(text) || demand) ? [labels.newDomain] : []),
  ], output?.critical_alerts) : [];
  const restrictions = riskList([...intake.warnings.restrictions, ...(listed || deceptiveDomains.length ? [labels.avoidLink] : []),
    ...(demand ? [labels.avoidSensitiveAction] : [])],
    output?.what_not_to_do);
  const office = businessMail && compareSenderOffice(text, run.businessContacts);
  run.discrepancies = office ? [office] : [];
  const offers = intake.paymentNotice ? compareOfferTerms(text, run.relationships, run.sources) : [];
  run.discrepancies.push(...offers);
  const modelNotes = [];
  for (const value of output?.attention_points ?? []) {
    const tagged = /^DIFF\s+(.{1,350}?)\s+\[MSG\]\s*«([^«»]{3,240})»\s+\[(S\d+)\]\s*«([^«»]{12,300})»[.。]?$/u.exec(value);
    if (!tagged) {
      if (!/^DIFF\b/u.test(value)) modelNotes.push(cleanText(value));
      continue;
    }
    const [, statement, observed, id, published] = tagged;
    const source = run.sources.find(row => row.id === id);
    const claim = cleanText(statement);
    if (!claim || !text.includes(observed) || !source ||
        ![source.excerpt, source.pageText, source.contactExcerpt].some(part => part && matchingQuote(published, part))) continue;
    if (intake.paymentNotice && !comparableOfferQuotes(observed, published)) continue;
    if (offers.some(row => row.sourceId === id && observed.includes(row.observed) && published.includes(row.published))) continue;
    if (office && normalizedName(observed).includes(normalizedName(office.observed))) continue;
    if (run.discrepancies.some(row => row.sourceId === id && row.claim === claim)) continue;
    run.discrepancies.push({ kind: 'comparison', claim, observed: cleanText(observed), published: cleanText(published), sourceId: id });
    modelNotes.push(claim);
  }
  const attention = [...new Set([...intake.warnings.attention, ...patterns.filter(id => id !== 'pressure').map(id => labels[id]),
    ...offers.map(diff => offerTermLabel(diff, labels)),
    ...(office ? [labels.addressDiff] : []),
    ...(askedForContacts && /e-?mail|correo|courriel|邮箱|ईमेल/iu.test(input.content) &&
      !run.businessContacts.some(row => row.kind === 'businessEmail') ? [labels.emailGap] : []),
    ...modelNotes.filter(Boolean)])];
  run.findings = findings;
  const publications = (run.relationships ?? []).filter(row => row.status === 'published').map(row => row.name);
  const orgFact = publications.length ? labels.platformPublication + ' ' + new Intl.ListFormat(input.locale).format(publications) + ' (' + target.organization + '). ' : '';
  run.universal = {
    risk_level: risk,
    confidence_score: confidence ?? 0,
    escalate_to_advanced_model: escalated,
    verdict_headline: intake.warnings.critical[0] || (intake.paymentNotice ? orgFact + labels.verifyCharge : !output || risk !== output.risk_level ? (intake.warnings.attention[0] || (patterns.length ? labels[risk] : labels.unknown)) : cleanText(output.verdict_headline) || labels.unknown),
    ...((output || intake.paymentNotice) && { social_engineering_triggers: quotedTriggers }),
    pressure_signals: [...new Set(quotedTriggers.map(row => row.trigger))],
    confirmed_facts: findings.filter(row => row.status === 'confirmed').map(row => row.claim),
    attention_points: attention,
    critical_alerts: critical,
    what_not_to_do: restrictions,
    recommended_action: highRisk || !output ? labels.action : cleanText(output.recommended_action, 550) || labels.action,
    memory_tag_to_save: patterns.length ? labels[patterns.at(-1)] : '',
  };
  run.universalHasModel = Boolean(output);
  run.memoryTags = patterns;
  const unresolvedLookup = intent?.service && !(destination || contactDestination) ||
    intent?.wantsPhone && !run.businessContacts.some(row => row.kind === 'businessPhone') &&
      !findings.some(row => /\d{3,}/u.test(row.claim) && /phone|helpline|telephone|téléphone|telefone|teléfono|telefon|电话|फ़ोन/iu.test(row.claim)) ||
    intent?.corporate && !exactRegistryRecord(intent,run.registryRecords) && !findings.some(row =>
      row.citations.some(id => run.sources.some(source => source.id === id && source.provider === 'Keenable')) &&
      (intent.corporate === 'relationship' ? /subsidi|parent|holding|dochter|filial|tochter|子公司|सहायक/iu :
        /SIREN|register|registr|Companies House|KVK|handels|注册|पंजी/iu).test(row.claim + ' ' + row.evidenceQuote));
  const hasGaps = unresolvedLookup || !output || !findings.length || unsupported || confidence < 85 || attention.length > 0 || run.problem;
  run.coverage = !input.external ? 'localComplete' : hasGaps ? (output || attempted || documentWarning ? 'reviewCompleteWithGaps' : 'needsSubject') : 'reviewComplete';
  if (output || findings.length) addEvent(run, 'factsReviewed');
  return { findings, confidence, risk };
}
