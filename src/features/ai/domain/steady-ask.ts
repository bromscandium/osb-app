import type { ProviderFailure, ProviderResult } from '@/lib/providers/types';
import type { TranslationKey } from '@/lib/i18n/keys';

export const TRIES = 2;
export const PAUSE_MS = 1500;

const RETRYABLE: readonly ProviderFailure[] = ['unavailable', 'network'];

export interface Answered {
  result: ProviderResult<string>;
  model: string;
  fellBack: boolean;
}

const retryable = (result: ProviderResult<string>): boolean =>
  !result.ok && RETRYABLE.includes(result.error.kind);

const pause = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

export const askSteadily = async (
  ask: (model: string) => Promise<ProviderResult<string>>,
  model: string,
  fallback: string | undefined,
  wait: (ms: number) => Promise<void> = pause,
): Promise<Answered> => {
  let result = await ask(model);

  for (let tried = 1; tried < TRIES && retryable(result); tried += 1) {
    await wait(PAUSE_MS);
    result = await ask(model);
  }

  if (!retryable(result) || !fallback || fallback === model) {
    return { result, model, fellBack: false };
  }

  return { result: await ask(fallback), model: fallback, fellBack: true };
};

export const AI_FAILURE_LABELS: Record<ProviderFailure, TranslationKey> = {
  credentials: 'ai.errors.credentials',
  network: 'ai.errors.network',
  rateLimited: 'ai.errors.rateLimited',
  malformed: 'ai.errors.malformed',
  unsupported: 'ai.errors.unsupported',
  unavailable: 'ai.errors.unavailable',
};
