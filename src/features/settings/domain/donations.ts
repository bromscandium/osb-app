import type { IconName } from '@/components/icons/names';
import { AUTHOR } from '@/config/project';

export const DONATION_CURRENCY = 'EUR';
export const DONATION_TIERS = [2, 5, 10] as const;
export type DonationTier = (typeof DONATION_TIERS)[number];

export interface DonationTarget {
  id: string;
  name: string;
  icon: IconName;
  url: string;
  amountKey: string | null;
}

export const donationTargets: readonly DonationTarget[] = [
  {
    id: 'kofi',
    name: 'Ko-fi',
    icon: 'HandCoins',
    url: `https://ko-fi.com/${AUTHOR}`,
    amountKey: 'amount',
  },
  {
    id: 'buymeacoffee',
    name: 'Buy Me a Coffee',
    icon: 'Coins',
    url: `https://buymeacoffee.com/${AUTHOR}`,
    amountKey: null,
  },
  {
    id: 'liberapay',
    name: 'Liberapay',
    icon: 'HandCoins',
    url: `https://liberapay.com/${AUTHOR}/donate`,
    amountKey: null,
  },
  {
    id: 'sponsors',
    name: 'GitHub Sponsors',
    icon: 'HeartPulse',
    url: `https://github.com/sponsors/${AUTHOR}`,
    amountKey: null,
  },
];

export const donationUrl = (
  target: DonationTarget,
  tier: DonationTier,
): string =>
  target.amountKey === null
    ? target.url
    : `${target.url}?${target.amountKey}=${tier}`;

export const localTier = (tier: DonationTier, rate: number): number =>
  Math.round(tier * rate * 100) / 100;

export const showsLocal = (currency: string, rate: number): boolean =>
  currency !== DONATION_CURRENCY && Number.isFinite(rate) && rate > 0;
