import type { TranslationKey } from '@/lib/i18n/keys';

export const payeeOrders = ['most', 'least', 'name'] as const;
export type PayeeOrder = (typeof payeeOrders)[number];

export const PAYEE_ORDER_LABELS: Record<PayeeOrder, TranslationKey> = {
  most: 'payees.orderMost',
  least: 'payees.orderLeast',
  name: 'payees.orderName',
};

export interface Ordered {
  name: string;
  usage: number;
}

export const inOrder = <Row extends Ordered>(
  rows: readonly Row[],
  order: PayeeOrder,
  locale: string,
): Row[] => {
  const held = [...rows];

  if (order === 'name') {
    return held.sort((one, other) =>
      one.name.localeCompare(other.name, locale),
    );
  }

  const turn = order === 'least' ? -1 : 1;

  return held.sort(
    (one, other) =>
      turn * (other.usage - one.usage) ||
      one.name.localeCompare(other.name, locale),
  );
};
