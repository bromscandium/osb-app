import { afterEach, describe, expect, it } from 'bun:test';

import { fetchCryptoRates } from '@/features/rates/domain/assets';

const real = globalThis.fetch;
const seen: { url: string; headers: Headers }[] = [];

const answer = (status: number, body: unknown) => {
  globalThis.fetch = ((url: string, init?: RequestInit) => {
    seen.push({ url, headers: new Headers(init?.headers) });
    return Promise.resolve(Response.json(body, { status }));
  }) as unknown as typeof fetch;
};

afterEach(() => {
  globalThis.fetch = real;
  seen.length = 0;
});

describe('fetchCryptoRates', () => {
  it('turns prices into rates against the base and skips bad prices', async () => {
    answer(200, { bitcoin: { uah: 4_000_000 }, ethereum: { uah: 0 } });

    const rates = await fetchCryptoRates('UAH');

    expect(rates.BTC).toBe(1 / 4_000_000);
    expect(rates.ETH).toBeUndefined();
    expect(seen[0]?.url).toContain('vs_currencies=uah');
    expect(seen[0]?.headers.get('x-cg-demo-api-key')).toBeNull();
  });

  it('sends a demo key as a header', async () => {
    answer(200, {});

    await fetchCryptoRates('USD', 'demo');

    expect(seen[0]?.headers.get('x-cg-demo-api-key')).toBe('demo');
  });

  it('fails on an error status', async () => {
    answer(429, {});

    const failure = await fetchCryptoRates('USD').catch(
      (error: unknown) => error,
    );

    expect(failure).toBeInstanceOf(Error);
  });
});
