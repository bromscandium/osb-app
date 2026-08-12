import { describe, expect, it } from 'bun:test';

import { FIAT_CODES, fiatName } from '@/features/rates/domain/fiat';

describe('the offered currencies', () => {
  it('covers far more than one device has ever fetched', () => {
    expect(FIAT_CODES.length).toBeGreaterThan(100);
  });

  it('holds the ones this ledger already uses', () => {
    for (const code of ['EUR', 'UAH', 'USD', 'CZK', 'INR']) {
      expect(FIAT_CODES).toContain(code);
    }
  });

  it('names every code it offers, since the device cannot', () => {
    for (const code of FIAT_CODES) {
      expect(fiatName(code)).toBeTruthy();
    }
  });

  it('reads a code whatever case it arrives in', () => {
    expect(fiatName('uah')).toBe(fiatName('UAH'));
  });

  it('says nothing rather than guessing at an unknown code', () => {
    expect(fiatName('XYZ')).toBeNull();
  });

  it('lists each code once', () => {
    expect(new Set(FIAT_CODES).size).toBe(FIAT_CODES.length);
  });
});
