import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';

export const version = 'universal-1';
export const levels = ['SAFE', 'LOW', 'MEDIUM', 'HIGH'];
export const textField = { type: 'string' };
export const listField = { type: 'array', items: textField, maxItems: 8 };
const properties = {
  risk_level: { type: 'string', enum: levels },
  confidence_score: { type: 'integer', minimum: 0, maximum: 100 },
  escalate_to_advanced_model: { type: 'boolean' },
  verdict_headline: textField,
  pressure_signals: listField,
  social_engineering_triggers: { type: 'array', maxItems: 8, items: { type: 'object',
    properties: { trigger: textField, evidence_quote: textField }, required: ['trigger', 'evidence_quote'], additionalProperties: false } },
  confirmed_facts: listField,
  attention_points: listField,
  critical_alerts: listField,
  what_not_to_do: listField,
  recommended_action: textField,
  memory_tag_to_save: textField,
};
export const schema = { type: 'object', properties, required: Object.keys(properties), additionalProperties: false };
const edgeFields = { name: textField, status: { type: 'string', enum: ['published', 'denied', 'unconfirmed'] }, sourceId: textField, quote: textField };
const relationshipField = { type: 'array', maxItems: 8, items: { type: 'object', properties: edgeFields, required: Object.keys(edgeFields), additionalProperties: false } };
export const corporateSchema = { ...schema, properties: { ...properties, corporate_relationships: relationshipField }, required: [...schema.required, 'corporate_relationships'] };
export const systemPrompt = await readFile(new URL('../soteria-system-prompt.md', import.meta.url), 'utf8');
export const promptRevision = createHash('sha256').update(systemPrompt).digest('hex');
export function validOutput(value) {
  return Boolean(value && Object.keys(value).length === Object.keys(properties).length && levels.includes(value.risk_level) &&
    Number.isInteger(value.confidence_score) && value.confidence_score >= 0 && value.confidence_score <= 100 &&
    typeof value.escalate_to_advanced_model === 'boolean' &&
    Array.isArray(value.social_engineering_triggers) && value.social_engineering_triggers.length <= 8 &&
    value.social_engineering_triggers.every(row => row && typeof row.trigger === 'string' && typeof row.evidence_quote === 'string') &&
    ['verdict_headline', 'recommended_action', 'memory_tag_to_save'].every(key => typeof value[key] === 'string') &&
    ['pressure_signals', 'confirmed_facts', 'attention_points', 'critical_alerts', 'what_not_to_do'].every(key =>
      Array.isArray(value[key]) && value[key].length <= listField.maxItems && value[key].every(item => typeof item === 'string')));
}

export function quickVerdict(level, headline, action, pressure = [], attention = []) {
  return {
    risk_level: level, confidence_score: 0, escalate_to_advanced_model: false, verdict_headline: headline,
    pressure_signals: pressure, confirmed_facts: [], attention_points: attention,
    critical_alerts: [], what_not_to_do: [],
    recommended_action: action, memory_tag_to_save: '',
  };
}
