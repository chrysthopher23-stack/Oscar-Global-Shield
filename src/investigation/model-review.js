import { addEvent, recordCall } from '../investigation-events.js';
import { isPublicRuleSource, languageNames } from '../analysis.js';
import { withoutRecipients, publishedEdges } from '../corporate-mail.js';
import { evidenceMaterial } from '../checklist.js';
import { servicePage } from '../official-lookup.js';
import { geminiModels, redact } from '../safety.js';
import { triggerNames } from '../../shared/universal-copy.js';
import { schema, corporateSchema, systemPrompt, validOutput } from './assessment-schema.js';
import { complex, cleanText } from './case-input.js';
import { restrictDocumentTransfer } from '../analysis/document-risk.js';

export async function reviewEvidence(run, input, providers, signal, intake, research, assessment) {
  const { labels, memory, text, observations, target, intent, businessMail, law, evidence, questions, localCritical } = intake;
  const { entityMatches, registryMatches, creditorNames } = research;
  const { technicalSignals, patterns, publisher } = assessment;
  let escalated = false;
  let output = null;
  const triggerEvidence = cleanText(evidence.join('\n'), 8_000);
  const usageFailures = new Set();
  if (input.external && providers.gemini && !restrictDocumentTransfer(observations.documentRisk)) {
    addEvent(run, 'crosscheck');
    const language = languageNames[input.locale];
    const publicSources = run.sources.filter(row => !['RDAP', 'Google Web Risk', 'Google Safe Browsing'].includes(row.provider));
    const officialLawSources = law ? publicSources.filter(row => isPublicRuleSource(row.domain)) : [];
    const lawSearch = officialLawSources.length > 0;
    const focus = [law, redact(text).slice(0, 350), target.organization, ...creditorNames.map(name => target.organization + ' ' + name)].filter(Boolean);
    const edgeEvidence = businessMail ? publishedEdges(creditorNames, target.organization, target.contactGroup, publicSources) : [];
    const preferred = new Set(publicSources.filter(row => servicePage(intent,row) || intent?.scope === row.domain || edgeEvidence.some(edge => edge.sourceId === row.id)).map(row => row.url));
    const sources = evidenceMaterial(lawSearch ? officialLawSources : publicSources, focus, preferred);
    if (lawSearch && publisher && !sources.some(row => row.id === publisher.id)) {
      const { id, url, title, domain, excerpt } = publisher;
      sources.push({ id, url, title, domain, excerpt: excerpt.slice(0, 400) });
    }
    const relevantMemory = memory.filter(pattern => patterns.includes(pattern));
    const material = { language, evidence: triggerEvidence, request: cleanText(questions.join(' ') || withoutRecipients(input.content), 900),
      triggerNames: triggerNames[input.locale], localCritical, ...(intake.warnings.attention.length && { localDiscrepancies: intake.warnings.attention }),
      organization: target.organization, market: input.market, sources, technical: technicalSignals,
      companyCandidates: run.companies, registry: run.registryRecords.map(({ url, ...row }) => row),
      coverage: { entityMatches, registryMatches, sourcesRetrieved: sources.length }, localPatterns: patterns,
      userLocalMemory: relevantMemory.map(id => labels[id]) };
    if (intent) material.publicLookup = { requested: cleanText(intent.request,600), service: intent.service, corporate: intent.corporate,
      publishedChannels: run.businessContacts, guidance: 'Answer each requested item with the supplied sources. Cite the service destination itself. State explicitly which requested items could not be verified.' };
    const withEdges = Boolean(businessMail && creditorNames.length);
    if (withEdges) material.commercialParties = { sender: target.organization, senderWebsite: target.contactGroup, creditors: creditorNames,
      excerpts: edgeEvidence, publishedChannels: run.businessContacts };
    const review = async (model, supplementary) => {
      try {
        const result = await providers.gemini(systemPrompt.replace('{{USER_LANGUAGE}}', language), material,
          withEdges ? corporateSchema : schema, signal, recordCall(run, { reason: supplementary ? 'followup' : 'crosscheck', sourceRefs: sources.map(row => row.id) }),
          [], { model, timeout: [3500, 6000, 10000][geminiModels.indexOf(model)] });
        if (!withEdges) return validOutput(result) ? result : null;
        const { corporate_relationships, ...assessment } = result ?? {};
        return validOutput(assessment) && Array.isArray(corporate_relationships) ? { ...assessment, corporate_relationships } : null;
      } catch (error) {
        signal.throwIfAborted();
        usageFailures.add(error.status);
        return null;
      }
    };
    output = await review(geminiModels[0], false);
    if ((!output && !usageFailures.has(401) && !usageFailures.has(403)) || output &&
        (output.confidence_score < 85 || output.escalate_to_advanced_model || complex.test(text))) {
      escalated = true;
      const second = await review(geminiModels[1], true);
      if (second) output = second;
      else if (!usageFailures.has(401) && !usageFailures.has(403)) output = await review(geminiModels[2], true) ?? output;
    }
  }
  return { output, triggerEvidence, usageFailures, escalated };
}
