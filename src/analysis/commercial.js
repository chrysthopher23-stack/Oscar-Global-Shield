import { redact } from '../safety.js';
import { matchingQuote, sourceSupports } from './evidence.js';

const commercialTopics = ['sales', 'truthMix', 'exaggeration', 'necessity'];

export function checkCommercial(result, sources, { local = {}, text = '' } = {}) {
  const rows = Array.isArray(result?.commercial) ? result.commercial.slice(0, 8) : [];
  return Object.fromEntries(commercialTopics.map(topic => {
    const fallback = local[topic] ?? { answer: 'unknown', citations: [] };
    if (topic === 'sales' && fallback.answer === 'yes') return [topic, fallback];
    const row = rows.find(item => item?.topic === topic);
    if (!row || !['yes', 'no'].includes(row.answer) || !matchingQuote(row.messageQuote, text)) return [topic, fallback];
    const excerpt = redact(row.messageQuote.trim());
    if (topic === 'sales') return row.answer === 'yes' ? [topic, { answer: 'yes', excerpt, reason: 'commercialOffer', citations: [] }] : [topic, fallback];
    const citations = sources.filter(source => Array.isArray(row.sourceIds) && row.sourceIds.includes(source.id) &&
      sourceSupports(source, row.supportQuote)).slice(0, 5).map(source => source.id);
    return [topic, citations.length ? { answer: row.answer, excerpt, reason: 'commercialCompared', citations } : fallback];
  }));
}
