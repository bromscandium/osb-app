import type { TranslationKey } from '@/lib/i18n/keys';

export const payeeOrders = ['most', 'least', 'az', 'za'] as const;
export type PayeeOrder = (typeof payeeOrders)[number];

export const PAYEE_ORDER_LABELS: Record<PayeeOrder, TranslationKey> = {
  most: 'payees.orderMost',
  least: 'payees.orderLeast',
  az: 'payees.orderAz',
  za: 'payees.orderZa',
};
