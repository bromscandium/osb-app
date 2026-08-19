import type { IconName } from '@/components/icons/names';
import type { TranslationKey } from '@/lib/i18n/keys';
import { BUY_ME_A_COFFEE_URL, MONOBASE_URL } from '@/config/project';

export const DONATION_CURRENCY = 'EUR';
export const DONATION_TIERS = [2, 5, 10] as const;
export type DonationTier = (typeof DONATION_TIERS)[number];

export interface DonationTarget {
  id: string;
  name: string;
  icon: IconName;
  url: string;
  hintKey: TranslationKey;
  amountKey: string | null;
}

const ALL: readonly DonationTarget[] = [
  {
    id: 'monobase',
    name: 'База',
    icon: 'Landmark',
    url: MONOBASE_URL,
    hintKey: 'about.donateMonobaseHint',
    amountKey: null,
  },
  {
    id: 'buymeacoffee',
    name: 'Buy Me a Coffee',
    icon: 'Coins',
    url: BUY_ME_A_COFFEE_URL,
    hintKey: 'about.donateCoffeeHint',
    amountKey: null,
  },
];

export const donationTargets: readonly DonationTarget[] = ALL.filter(
  (target) => target.url.trim().length > 0,
);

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
