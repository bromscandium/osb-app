import type { IconName } from '@/components/icons/names';
import type { TransactionType } from '@/lib/db/schema/transactions';

export type DirectionTone = 'expense' | 'income' | 'transfer' | 'muted';

export interface Direction {
  icon: IconName;
  tone: DirectionTone;
}

const DIRECTIONS: Record<TransactionType, Direction> = {
  expense: { icon: 'ArrowDownLeft', tone: 'expense' },
  income: { icon: 'ArrowUpRight', tone: 'income' },
  transfer: { icon: 'ArrowLeftRight', tone: 'transfer' },
  opening: { icon: 'ArrowLeftRight', tone: 'muted' },
  correction: { icon: 'Scale', tone: 'muted' },
};

const BY_SIGN: readonly TransactionType[] = ['expense', 'income'];
const TONE_BY_SIGN: readonly TransactionType[] = ['correction', 'opening'];

export const directionOf = (type: TransactionType, amount = 0): Direction => {
  if (amount === 0) return DIRECTIONS[type];

  if (BY_SIGN.includes(type)) {
    return DIRECTIONS[amount > 0 ? 'income' : 'expense'];
  }

  if (TONE_BY_SIGN.includes(type)) {
    return {
      icon: DIRECTIONS[type].icon,
      tone: amount > 0 ? 'income' : 'expense',
    };
  }

  return DIRECTIONS[type];
};

export const directionOfTotal = (total: number): Direction =>
  total === 0
    ? DIRECTIONS.opening
    : DIRECTIONS[total > 0 ? 'income' : 'expense'];

export const SPLIT_ICON: IconName = 'ChartPie';

export const badgeFallbackFor = (type: TransactionType): IconName =>
  type === 'correction' ? DIRECTIONS.correction.icon : 'CircleDashed';

const NAMED_BY_TYPE: readonly TransactionType[] = ['correction', 'opening'];

export const isNamedByType = (type: TransactionType): boolean =>
  NAMED_BY_TYPE.includes(type);
