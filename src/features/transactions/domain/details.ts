import type { IconName } from '@/components/icons/names';
import type { TranslationKey } from '@/lib/i18n/keys';

export interface DetailSource {
  ownAmount: string;
  baseAmount: string | null;
  received: string | null;
  rate: string | null;
  account: string | null;
  counterAccount: string | null;
  category: string | null;
  payee: string | null;
  tags: string | null;
  when: string;
  type: string;
  status: string;
  origin: string | null;
  connection: string | null;
  recurrence: string | null;
  reference: string | null;
  created: string | null;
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

export interface DetailRow {
  id: string;
  label: TranslationKey;
  value: string;
  icon: IconName;
  tint?: string;
  mark?: IconName;
  lead?: boolean;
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
  { id: 'baseAmount', label: 'transactions.baseRate', icon: 'Globe' },
  { id: 'received', label: 'transactions.received', icon: 'ArrowDownLeft' },
  { id: 'rate', label: 'transactions.rate', icon: 'Repeat' },
  {
    id: 'counterAccount',
    label: 'transactions.counterAccount',
    icon: 'ArrowLeftRight',
  },
  { id: 'payee', label: 'transactions.item', icon: 'ShoppingBag' },
  { id: 'tags', label: 'transactions.tags', icon: 'Tags' },
  { id: 'type', label: 'transactions.type.title', icon: 'Receipt' },
  { id: 'recurrence', label: 'transactions.recurrence', icon: 'RefreshCw' },
  { id: 'note', label: 'transactions.note', icon: 'BookOpen' },
  { id: 'when', label: 'transactions.date', icon: 'CalendarDays' },
];

const SYNC_SPECS: readonly DetailSpec[] = [
  { id: 'connection', label: 'transactions.connection', icon: 'Landmark' },
  { id: 'origin', label: 'transactions.source', icon: 'FileUp' },
  { id: 'reference', label: 'transactions.reference', icon: 'Copy' },
  { id: 'created', label: 'transactions.created', icon: 'CalendarDays' },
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

export const syncDetailsOf = (from: DetailSource): readonly DetailRow[] =>
  listed(SYNC_SPECS, from);
