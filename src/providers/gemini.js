import { geminiModels } from '../safety.js';
import { request, ProviderError } from './transport.js';

export function createGemini(geminiKey, limiter) {
  if (!geminiKey) return null;
  return async (system, input, schema, signal, record, images = [], policy) => {
    const parts = [{ text: JSON.stringify(input) }, ...images.map(({ mimeType, data }) => ({ inlineData: { mimeType, data } }))];
    const models = policy?.model ? [policy.model] : geminiModels;
    for (const model of models) {
      await limiter.take(model, signal, () => record('quota', model));
      record('request', model);
      try {
        const { data } = await request(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
          signal, timeout: policy?.timeout ?? (policy?.model ? 42_000 : 28_000), headers: { 'x-goog-api-key': geminiKey }, body: {
            systemInstruction: { parts: [{ text: system }] },
            contents: [{ role: 'user', parts }],
            generationConfig: {
              responseMimeType: 'application/json', responseJsonSchema: schema, maxOutputTokens: policy?.maxOutputTokens ?? (policy?.model ? 2100 : 4096),
              thinkingConfig: { thinkingLevel: 'LOW' },
            },
          },
        });
        const usage = data.usageMetadata ?? {};
        const content = data.candidates?.[0]?.content?.parts?.filter(part => !part.thought).map(part => part.text ?? '').join('');
        let output;
        try {
          if (!content) throw new ProviderError(422);
          output = JSON.parse(content);
        } finally {
          const findingRefs = Array.isArray(output?.findings) ?
            output.findings.flatMap(row => /^C[1-8]$/u.test(row?.checkId) ? [row.checkId] : []) : [];
          record('response', model, {
            inputTokens: usage.promptTokenCount ?? null, outputTokens: usage.candidatesTokenCount ?? null,
            thinkingTokens: usage.thoughtsTokenCount ?? null,
              ...(Number.isFinite(usage.cachedContentTokenCount) && { cachedTokens: usage.cachedContentTokenCount }),
          }, findingRefs.length ? { findingRefs: [...new Set(findingRefs)] } : undefined);
        }
        return output;
      } catch (error) {
        signal.throwIfAborted();
        record('failed', model, { status: error.status ?? null, ...(error.name === 'TimeoutError' && { timeout: true }) });
        if (model === models.at(-1) || (error.status && error.status !== 429 && error.status < 500) ||
            (policy && !policy.reserve?.())) throw error;
      }
    }
  };
}
