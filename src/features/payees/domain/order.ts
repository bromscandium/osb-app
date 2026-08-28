import type { TranslationKey } from '@/lib/i18n/keys';

export const payeeOrders = ['most', 'least', 'az', 'za'] as const;
export type PayeeOrder = (typeof payeeOrders)[number];

export const PAYEE_ORDER_LABELS: Record<PayeeOrder, TranslationKey> = {
  most: 'payees.orderMost',
  least: 'payees.orderLeast',
  az: 'payees.orderAz',
  za: 'payees.orderZa',
};

export interface Ordered {
  name: string;
  usage: number;
}

export type Compare = (one: string, other: string) => number;

export const namesIn =
  (locale: string): Compare =>
  (one, other) =>
    one.localeCompare(other, locale, { sensitivity: 'base', numeric: true });

export const inOrder = <Row extends Ordered>(
  rows: readonly Row[],
  order: PayeeOrder,
  compare: Compare,
): Row[] => {
  const held = [...rows];

  if (order === 'az')
    return held.sort((one, other) => compare(one.name, other.name));
  if (order === 'za')
    return held.sort((one, other) => compare(other.name, one.name));

  const turn = order === 'least' ? -1 : 1;

  return held.sort(
    (one, other) =>
      turn * (other.usage - one.usage) || compare(one.name, other.name),
  );
};
