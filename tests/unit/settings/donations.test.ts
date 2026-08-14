import { describe, expect, it } from 'bun:test';

import {
  DONATION_CURRENCY,
  DONATION_TIERS,
  donationTargets,
  donationUrl,
  localTier,
  showsLocal,
} from '@/features/settings/domain/donations';

describe('donation tiers', () => {
  it('offers three, smallest first', () => {
    expect([...DONATION_TIERS]).toEqual([2, 5, 10]);
  });

  it('charges in one currency, whatever the phone is set to', () => {
    expect(DONATION_CURRENCY).toBe('EUR');
  });
});

describe('donationUrl', () => {
  const withAmount = donationTargets.find(
    (target) => target.amountKey !== null,
  );
  const without = donationTargets.find((target) => target.amountKey === null);

  it('carries the amount where the platform takes one', () => {
    expect(withAmount && donationUrl(withAmount, 5)).toContain('=5');
  });

  it('leaves the link alone where the platform does not', () => {
    expect(without && donationUrl(without, 5)).toBe(without?.url);
  });

  it('sends everyone to a page over https', () => {
    for (const target of donationTargets) {
      expect(donationUrl(target, 2)).toStartWith('https://');
    }
  });
});

describe('the local figure', () => {
  it('converts at the rate it was given', () => {
    expect(localTier(5, 45.5)).toBe(227.5);
  });

  it('rounds to the nearest hundredth rather than showing a tail', () => {
    expect(localTier(2, 1.23456)).toBe(2.47);
  });

  it('is not shown when it would only repeat the charge', () => {
    expect(showsLocal('EUR', 1)).toBe(false);
  });

  it('is not shown when there is no usable rate', () => {
    expect(showsLocal('UAH', 0)).toBe(false);
    expect(showsLocal('UAH', Number.NaN)).toBe(false);
    expect(showsLocal('UAH', 45.5)).toBe(true);
  });
});
