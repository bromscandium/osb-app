import { describe, expect, it } from 'bun:test';

import { MCC_BANDS, mccName, mccNames } from '@/lib/providers/mcc';

describe('mccName', () => {
  it('names a supermarket', () => {
    expect(mccName(5411)).toBe('Groceries');
  });

  it('names a restaurant', () => {
    expect(mccName(5812)).toBe('Restaurants');
  });

  it('names a taxi ahead of the wider transport band', () => {
    expect(mccName(4121)).toBe('Taxi');
  });

  it('names a fuel station', () => {
    expect(mccName(5541)).toBe('Fuel');
  });

  it('leaves an unknown code alone', () => {
    expect(mccName(9999)).toBeNull();
  });

  it('leaves a missing code alone', () => {
    expect(mccName(null)).toBeNull();
  });

  it('rejects a fractional code', () => {
    expect(mccName(5411.5)).toBeNull();
  });

  it('keeps every band the right way round', () => {
    for (const band of MCC_BANDS)
      expect(band.from).toBeLessThanOrEqual(band.to);
  });
});

describe('mccNames', () => {
  it('puts the band name first, lowercased', () => {
    expect(mccNames(5411)[0]).toBe('groceries');
  });

  it('accepts the singular a person would actually type', () => {
    expect(mccNames(5411)).toContain('grocery');
  });

  it('offers nothing for a code in no band', () => {
    expect(mccNames(9999)).toEqual([]);
  });

  it('every band carries at least its own name', () => {
    for (const band of MCC_BANDS) {
      expect(mccNames(band.from).length).toBeGreaterThan(0);
    }
  });
});
