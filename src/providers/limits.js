import { setTimeout as delay } from 'node:timers/promises';

export const geminiModels = Object.freeze(['gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-4-hydrogen']);
const [flashLite, flash] = geminiModels;

function nextAttemptAt(attempts, model, now) {
  const own = attempts.filter(attempt => attempt.model === model);
  return Math.max(
    attempts.length >= 15 ? attempts[0].at + 60_000 : now,
    own.length >= (model === flashLite ? 15 : 5) ? own[0].at + 60_000 : now,
    model === flash && own.length ? own.at(-1).at + 15_000 : now,
  );
}

export class GeminiLimiter {
  #attempts = [];
  #store;

  constructor(store = null) {
    this.#store = store;
  }

  #reserveInMemory(model) {
    const now = Date.now();
    this.#attempts = this.#attempts.filter(attempt => attempt.at > now - 60_000);
    const unlock = nextAttemptAt(this.#attempts, model, now);
    if (unlock > now) return unlock;
    this.#attempts.push({ model, at: now });
    return null;
  }

  async take(model, signal, waiting = () => {}) {
    for (;;) {
      signal.throwIfAborted();
      const unlock = this.#store ? this.#store.reserve(model, nextAttemptAt) : this.#reserveInMemory(model);
      if (unlock === null) return;
      waiting();
      await delay(Math.max(1, unlock - Date.now() + 1), undefined, { signal });
    }
  }
}
