import { addEvent } from './investigation-events.js';
import { prepareCase } from './investigation/intake.js';
import { resolveKnownCase } from './investigation/intake-gate.js';
import { collectEvidence } from './investigation/research.js';
import { assessEvidence } from './investigation/evaluate.js';
import { reviewEvidence } from './investigation/model-review.js';
import { publishFindings } from './investigation/findings.js';
import { cacheResults } from './investigation/cache-publication.js';

export async function investigateUniversal(run, input, providers, stopSignal) {
  const signal = AbortSignal.any([stopSignal, AbortSignal.timeout(100_000)]);
  addEvent(run, input.external ? 'started' : 'localStarted');
  await new Promise(resolve => setImmediate(resolve));
  signal.throwIfAborted();
  const finish = () => {
    signal.throwIfAborted();
    run.status = 'completed';
    run.progress = 100;
    addEvent(run, 'reportReady');
    addEvent(run, run.coverage);
  };
  const intake = await prepareCase(run, input, providers, signal);
  const cacheKeys = await resolveKnownCase(run, input, providers, signal, intake);
  if (!cacheKeys) { finish(); return; }
  const research = await collectEvidence(run, input, providers, signal, intake);
  const assessment = assessEvidence(run, input, intake, research);
  const review = await reviewEvidence(run, input, providers, signal, intake, research, assessment);
  const result = publishFindings(run, input, intake, research, assessment, review);
  await cacheResults(run, input, providers, signal, { intake, research, assessment, review, result, cacheKeys });
  finish();
}
