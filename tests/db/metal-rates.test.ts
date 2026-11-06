import { afterEach, beforeEach, describe, expect, it } from 'bun:test';

import { currencyName } from '@/features/rates/domain/currency-names';
import { mockSecrets } from './helpers';

const secrets = mockSecrets();

const { fetchMetalRates } = await import('@/features/rates/domain/metals');

const realFetch = globalThis.fetch;
const failure = (): Promise<string | null> =>
  fetchMetalRates('UAH').then(
    () => null,
    (error: unknown) => (error instanceof Error ? error.message : null),
  );
const asked: string[] = [];

const answer = (response: () => Response): void => {
  globalThis.fetch = Object.assign(
    (input: RequestInfo | URL) => {
      asked.push(new Request(input).url);
      return Promise.resolve(response());
    },
    { preconnect: realFetch.preconnect },
  );
};

beforeEach(() => {
  secrets.clear();
  asked.length = 0;
});

afterEach(() => {
  globalThis.fetch = realFetch;
});

describe('fetchMetalRates', () => {
  it('asks nothing without a key', async () => {
    answer(() => Response.json({}));

    expect(await fetchMetalRates('UAH')).toEqual({});
    expect(asked).toEqual([]);
  });

  it('keeps only positive numeric rates for known metals', async () => {
    secrets.set('rates.metalsApiKey', 'k&1');
    answer(() =>
      Response.json({
        success: true,
        rates: { XAU: 0.00001, XAG: 0, XPT: 'x', XYZ: 3 },
      }),
    );

    expect(await fetchMetalRates('UAH')).toEqual({ XAU: 0.00001 });
    expect(asked[0]).toContain('access_key=k%261');
    expect(asked[0]).toContain('base=UAH');
    expect(asked[0]).toContain('symbols=XAU,XAG,XPT,XPD');
  });

  it('fails on an error status, a refusal or a missing table', async () => {
    secrets.set('rates.metalsApiKey', 'k');

    answer(() => new Response('', { status: 500 }));
    expect(await failure()).toBe('Metal rates unavailable');

    answer(() => Response.json({ success: false, rates: { XAU: 1 } }));
    expect(await failure()).toBe('Metal rates unavailable');

    answer(() => Response.json({ success: true }));
    expect(await failure()).toBe('Metal rates unavailable');
  });
});

describe('currencyName', () => {
  it('names a currency in the locale and remembers it', () => {
    const first = currencyName('USD', 'en');

    expect(first).toBe('US Dollar');
    expect(currencyName('USD', 'en')).toBe(first);
  });

  it('has no name for a code it cannot name or a broken locale', () => {
    expect(currencyName('QQQ', 'en')).toBeNull();
    expect(currencyName('USD', '!!')).toBeNull();
  });
});
