import { Factory } from 'fishery';

import type { SearchableRow } from '@/features/transactions/domain/filter';
import { toMicros } from '@/lib/money';

export const searchableRow = Factory.define<SearchableRow>(({ sequence }) => ({
  id: `tx-${sequence}`,
  counterAccountId: null,
  type: 'expense',
  amount: toMicros(-85),
  currency: 'UAH',
  fxRate: 1,
  occurredAt: '2026-08-03T09:12:44.000Z',
  note: null,
  accountName: 'Mono black',
  categoryName: 'Coffee',
  itemsLine: 'Aroma Kava',
  accountId: 'account-1',
  categoryId: 'category-1',
  tagNames: [],
}));
