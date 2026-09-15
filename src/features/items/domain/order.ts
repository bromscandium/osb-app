import type { TranslationKey } from '@/lib/i18n/keys';

export const itemOrders = ['most', 'least', 'az', 'za'] as const;
export type ItemOrder = (typeof itemOrders)[number];

export const ITEM_ORDER_LABELS: Record<ItemOrder, TranslationKey> = {
  most: 'items.orderMost',
  least: 'items.orderLeast',
  az: 'items.orderAz',
  za: 'items.orderZa',
};
