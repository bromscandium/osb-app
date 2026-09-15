import type { CategoryRow } from '@/features/calendar/domain/by-category';
import {
  allItemsIn,
  tidyItems,
} from '@/features/transactions/domain/items';
import { baseAmount } from '@/lib/money/base-amount';
import { microsFromRaw, type Micros } from '@/lib/money';

export interface ItemTotal {
  key: string;
  name: string;
  count: number;
  total: Micros;
}

const folded = (name: string): string => name.toLocaleLowerCase();

export const boughtItems = (
  rows: readonly CategoryRow[],
  baseCurrency: string,
): ItemTotal[] => {
  const totals = new Map<string, ItemTotal>();

  for (const row of rows) {
    if (row.type !== 'expense') continue;

    const items = allItemsIn(row.itemsLine ?? '');
    if (items.length === 0) continue;

    const each = Number(baseAmount(row, baseCurrency)) / items.length;

    for (const item of items) {
      const key = folded(item);
      const held = totals.get(key) ?? {
        key,
        name: item,
        count: 0,
        total: microsFromRaw(0),
      };

      totals.set(key, {
        ...held,
        count: held.count + 1,
        total: microsFromRaw(held.total + each),
      });
    }
  }

  return [...totals.values()].sort((a, b) => a.total - b.total);
};

export interface TagLink {
  transactionId: string;
  name: string;
}

export const taggedTotals = (
  rows: readonly CategoryRow[],
  links: readonly TagLink[],
  baseCurrency: string,
): ItemTotal[] => {
  const byTransaction = new Map<string, string[]>();

  for (const link of links) {
    const held = byTransaction.get(link.transactionId) ?? [];
    held.push(link.name);
    byTransaction.set(link.transactionId, held);
  }

  const totals = new Map<string, ItemTotal>();

  for (const row of rows) {
    if (row.type !== 'expense') continue;

    const names = byTransaction.get(row.id) ?? [];
    if (names.length === 0) continue;

    const each = Number(baseAmount(row, baseCurrency)) / names.length;

    for (const tag of names) {
      const key = folded(tag);
      const held = totals.get(key) ?? {
        key,
        name: tag,
        count: 0,
        total: microsFromRaw(0),
      };

      totals.set(key, {
        ...held,
        count: held.count + 1,
        total: microsFromRaw(held.total + each),
      });
    }
  }

  return [...totals.values()].sort((a, b) => a.total - b.total);
};

export const wholeLines = (
  rows: readonly CategoryRow[],
  baseCurrency: string,
): ItemTotal[] => {
  const totals = new Map<string, ItemTotal>();

  for (const row of rows) {
    if (row.type !== 'expense') continue;

    const line = tidyItems(row.itemsLine ?? '');
    if (line.length === 0) continue;

    const key = folded(line);
    const held = totals.get(key) ?? {
      key,
      name: line,
      count: 0,
      total: microsFromRaw(0),
    };

    totals.set(key, {
      ...held,
      count: held.count + 1,
      total: microsFromRaw(held.total + Number(baseAmount(row, baseCurrency))),
    });
  }

  return [...totals.values()].sort((a, b) => a.total - b.total);
};
