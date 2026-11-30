import { labelsFor } from './locales/index.js';

export const dictionaries = labelsFor('interface');

export const milestones = {
  started: 'started', localStarted: 'localStarted', signals: 'contentAnalyzed', domainsObserved: 'domainsObserved',
  imagesReading: 'imagesReading', imagesRead: 'imagesRead',
  injection: 'injection', searchStarted: 'searchStarted', sources: 'searchStarted', sourcesLocated: 'sourcesLocated',
  relationshipsMapped: 'relationshipsMapped', relationshipsReviewed: 'relationshipsReviewed', crosscheck: 'crosscheck', factsReviewed: 'factsReviewed',
  followup: 'followup',
  reportReady: 'reportReady', lookupEmpty: 'lookupEmpty', needsSubject: 'needsSubject', failed: 'failed', cancelled: 'cancelled',
  reviewCompleteWithGaps: 'reviewCompleteWithGaps',
};

export function formatUsage(usage = {}, locale) {
  const formatCost = new Intl.NumberFormat(locale, { style: 'currency', currency: 'USD', maximumFractionDigits: 6 });
  const names = { inputTokens: 'tokensIn', outputTokens: 'tokensOut', thinkingTokens: 'thinkingTokens', results: 'evidenceCount', companyMatches: 'companyMatches', costUsd: 'cost', credits: 'credits', remaining: 'remaining' };
  return Object.entries(usage).flatMap(([key, value]) => {
    if (value == null) return [];
    if (['queryRef', 'filterRef'].includes(key) && typeof value === 'string') return [value];
    if (key === 'sourceRefs' && Array.isArray(value)) return value.length ? [`${dictionaries[locale].sources} ${value.join(', ')}`] : [];
    if (!Object.hasOwn(names, key)) return key === 'status' ? [`HTTP ${value}`] : [];
    return [`${dictionaries[locale][names[key]]} ${key === 'costUsd' ? formatCost.format(value) : value.toLocaleString(locale)}`];
  });
}
