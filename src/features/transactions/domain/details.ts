import type { IconName } from '@/components/icons/names';
import type { TranslationKey } from '@/lib/i18n/keys';

export interface DetailSource {
  ownAmount: string;
  baseAmount: string | null;
  received: string | null;
  fee: string | null;
  rate: string | null;
  account: string | null;
  balanceBefore: string | null;
  balanceAfter: string | null;
  category: string | null;
  tags: string | null;
  when: string;
  status: string;
  recurrence: string | null;
  note: string | null;
}

export const MOST_RATE_DIGITS = 4;

export const rateLine = (
  from: string,
  to: string,
  rate: number,
  flipped: boolean,
): string => {
  const shown = flipped ? 1 / rate : rate;
  const [left, right] = flipped ? [to, from] : [from, to];

  return `1 ${left} = ${Number(shown.toFixed(MOST_RATE_DIGITS))} ${right}`;
};

export interface DetailChip {
  key: string;
  label: string;
  color: string;
}

export interface DetailRow {
  id: string;
  label: TranslationKey;
  value: string;
  icon: IconName;
  tint?: string;
  mark?: IconName;
  lead?: boolean;
  chips?: readonly DetailChip[];
  paint?: readonly (string | null)[];
}

interface DetailSpec {
  id: keyof DetailSource;
  label: TranslationKey;
  icon: IconName;
}

const SPECS: readonly DetailSpec[] = [
  { id: 'category', label: 'transactions.category', icon: 'Shapes' },
  { id: 'account', label: 'transactions.account', icon: 'Wallet' },
  { id: 'ownAmount', label: 'transactions.amount', icon: 'Coins' },
  { id: 'status', label: 'transactions.status', icon: 'Check' },
  { id: 'tags', label: 'transactions.tags', icon: 'Tags' },
  { id: 'note', label: 'transactions.note', icon: 'BookOpen' },
  { id: 'recurrence', label: 'transactions.recurrence', icon: 'RefreshCw' },
];

const MONEY_SPECS: readonly DetailSpec[] = [
  { id: 'baseAmount', label: 'transactions.baseRate', icon: 'Globe' },
  { id: 'received', label: 'transactions.received', icon: 'ArrowDownLeft' },
  { id: 'fee', label: 'transactions.fee', icon: 'Percent' },
  { id: 'rate', label: 'transactions.rate', icon: 'Repeat' },
  {
    id: 'balanceBefore',
    label: 'transactions.balanceBefore',
    icon: 'Scale',
  },
  { id: 'balanceAfter', label: 'transactions.balanceAfter', icon: 'Scale' },
];

const WHEN_SPECS: readonly DetailSpec[] = [
  { id: 'when', label: 'transactions.date', icon: 'CalendarDays' },
];

const listed = (
  specs: readonly DetailSpec[],
  from: DetailSource,
): readonly DetailRow[] =>
  specs.reduce<DetailRow[]>((held, spec) => {
    const value = from[spec.id];

    if (value !== null && value.trim().length > 0) {
      held.push({ id: spec.id, label: spec.label, value, icon: spec.icon });
    }

    return held;
  }, []);

export const detailsOf = (from: DetailSource): readonly DetailRow[] =>
  listed(SPECS, from);

export const moneyDetailsOf = (from: DetailSource): readonly DetailRow[] =>
  listed(MONEY_SPECS, from);

export const whenDetailOf = (from: DetailSource): readonly DetailRow[] =>
  listed(WHEN_SPECS, from);
