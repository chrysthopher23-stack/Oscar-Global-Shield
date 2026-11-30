import { GeminiLimiter } from './safety.js';
import { request } from './providers/transport.js';
import { createGemini } from './providers/gemini.js';
import { createKeenable } from './providers/keenable.js';
import { createAkta } from './providers/akta.js';

export { addSources } from './providers/sources.js';
export { imageSchema, translationSchema } from './providers/schemas.js';
import { lookupCompany } from './fileclerk.js';
import { readPublicSource } from './solari.js';
import { openGeminiAttempts } from './gemini-attempts.js';
import { createSharedCache, createThreatIntelligence } from './threat-intelligence.js';

export function createProviders(env = process.env) {
  const geminiKey = env.GEMINI_API_KEY?.trim();
  const limiter = new GeminiLimiter(geminiKey && env === process.env ? openGeminiAttempts() : null);
  const keenableKey = env.KEENABLE_API_KEY?.trim();
  const aktaKey = env.AKTA_API_KEY?.trim();
  const solariKey = env.SOLARI_API_KEY?.trim();
  const solariEnabled = solariKey && env.SOLARI_READ_PUBLIC_PAGES === '1';
  const intelligence = createThreatIntelligence(env, request);
  const sharedCache = createSharedCache(env, request);

  return {
    ...intelligence,
    sharedCache,
    patternCacheSecret: env.SOTERIA_CACHE_SECRET?.trim() || env.UPSTASH_REDIS_REST_TOKEN?.trim() || geminiKey,
    configuration: {
      Gemini: geminiKey ? 'configured' : 'unconfigured',
      Keenable: keenableKey ? 'configured' : 'free',
      'akta.pro': aktaKey ? 'configured' : 'unconfigured',
      FileClerk: 'free',
      Solari: solariEnabled ? 'configured' : solariKey ? 'connectionOnly' : 'unconfigured',
    },
    fileclerk: (query, signal) => lookupCompany(query, signal, request),
    gemini: createGemini(geminiKey, limiter),
    ...createKeenable(keenableKey),
    akta: createAkta(aktaKey),
    solari: solariEnabled ? (url, signal) => readPublicSource(url, signal, solariKey, request) : null,
  };
}
