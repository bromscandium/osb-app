import { describe, expect, it } from 'bun:test';

import {
  keptRates,
  ratesFor,
  readRateMap,
  sourceUrl,
} from '@/features/rates/domain/rate-source';

describe('reading rates from any source', () => {
  it('accepts the common shapes', () => {
    expect(readRateMap({ base: 'EUR', rates: { USD: 1.1 } })).toEqual({
      USD: 1.1,
    });
    expect(readRateMap({ conversion_rates: { uah: 50 } })).toEqual({ UAH: 50 });
    expect(readRateMap({ data: { BTC: 0.00001 } })).toEqual({ BTC: 0.00001 });
  });

  it('keeps only codes with a positive number', () => {
    expect(
      readRateMap({ rates: { USD: 1.1, BAD: -1, XX: 'a', 'not a code': 3 } }),
    ).toEqual({ USD: 1.1 });
  });

  it('turns down a reply that holds no rates', () => {
    expect(readRateMap({ result: 'error' })).toBeNull();
    expect(readRateMap('nope')).toBeNull();
  });
});

describe('an address with the base in it', () => {
  it('fills in the base currency', () => {
    expect(sourceUrl('https://x.test/latest/{base}?k=1', 'eur')).toBe(
      'https://x.test/latest/EUR?k=1',
    );
  });
});

describe('keeping earlier rates', () => {
  it('keeps codes a fresh fetch left out when the base is the same', () => {
    expect(
      keptRates({ base: 'EUR', rates: { BTC: 1, USD: 1 } }, 'EUR', { USD: 2 }),
    ).toEqual({ BTC: 1, USD: 2 });
  });

  it('starts over when the base changed', () => {
    expect(
      keptRates({ base: 'USD', rates: { BTC: 1 } }, 'EUR', { USD: 2 }),
    ).toEqual({ USD: 2 });
  });
});

describe('a source quoted in another base', () => {
  it('re-expresses its rates in ours', () => {
    expect(
      ratesFor({ base: 'USD', rates: { EUR: 0.5, UAH: 40 } }, 'EUR'),
    ).toEqual({ EUR: 1, UAH: 80 });
  });

  it('refuses a map in another base it cannot convert', () => {
    expect(
      ratesFor({ base: 'USD', rates: { BTC: 0.00001 } }, 'UAH'),
    ).toBeNull();
  });
});
