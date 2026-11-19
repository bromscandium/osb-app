import { afterEach, describe, expect, it } from 'bun:test';

import { fetchRatesOrFree } from '@/features/rates/domain/api';

const real = globalThis.fetch;
const asked: string[] = [];

const answer = (url: string): Response => {
  asked.push(url);
  if (url.includes('stale-key')) {
    return new Response('{"result":"error"}', { status: 403 });
  }

  return Response.json({ base_code: 'UAH', rates: { UAH: 1, USD: 0.025 } });
};

afterEach(() => {
  globalThis.fetch = real;
  asked.length = 0;
});

describe('fetchRatesOrFree', () => {
  it('falls back to the free endpoint when the key fails', async () => {
    globalThis.fetch = ((input: string) =>
      Promise.resolve(answer(input))) as unknown as typeof fetch;

    const table = await fetchRatesOrFree('UAH', 'stale-key');

    expect(table.rates.USD).toBe(0.025);
    expect(asked).toHaveLength(2);
  });

  it('passes the failure on when there was no key to drop', async () => {
    globalThis.fetch = (() =>
      Promise.resolve(
        new Response('', { status: 500 }),
      )) as unknown as typeof fetch;

    const failure = await fetchRatesOrFree('UAH', null).catch(
      (error: unknown) => error,
    );

    expect(failure).toBeInstanceOf(Error);
  });
});
