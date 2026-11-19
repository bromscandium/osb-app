import { afterEach, describe, expect, it } from 'bun:test';

import { mockLedger, mockSecrets, mockSettingsMirror } from './helpers';

mockLedger();
mockSettingsMirror();
const held = mockSecrets();

const { useRatesStore } = await import('@/store/rates');

const real = globalThis.fetch;
const asked: string[] = [];

const answer = (url: string): Response => {
  asked.push(url);
  if (url.includes('stale-key')) {
    return new Response('{"result":"error"}', { status: 403 });
  }
  if (url.includes('open.er-api.com')) {
    return new Response(
      JSON.stringify({ base_code: 'UAH', rates: { UAH: 1, USD: 0.025 } }),
    );
  }

  return new Response('{}');
};

afterEach(() => {
  globalThis.fetch = real;
  asked.length = 0;
});

describe('refreshing rates with a stale key', () => {
  it('falls back to the free endpoint', async () => {
    held.set('rates.fiat', 'stale-key');
    globalThis.fetch = ((input: string) =>
      Promise.resolve(answer(input))) as unknown as typeof fetch;

    const table = await useRatesStore.getState().refresh('UAH');

    expect(table?.rates.USD).toBe(0.025);
    expect(asked.some((url) => url.includes('stale-key'))).toBe(true);
  });
});
