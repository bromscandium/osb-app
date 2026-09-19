import type { CategoryRow } from '@/features/calendar/domain/by-category';
import { allItemsIn, tidyItems } from '@/features/transactions/domain/items';
import { baseAmount } from '@/lib/money/base-amount';
import { microsFromRaw, type Micros } from '@/lib/money';

export interface ItemTotal {
  key: string;
  name: string;
  count: number;
  total: Micros;
}

const folded = (name: string): string => name.toLocaleLowerCase();

export interface ItemLink {
  transactionId: string;
  name: string;
  amount: number | null;
}

interface Priced {
  name: string;
  spent: number;
}

const pricedLines = (
  row: CategoryRow,
  links: readonly ItemLink[],
  baseCurrency: string,
): Priced[] => {
  const whole = Math.abs(Number(baseAmount(row, baseCurrency)));
  const rate = row.amount === 0 ? 1 : whole / Math.abs(row.amount);

  const named = links.length > 0 ? links : null;

  const lines =
    named ??
    allItemsIn(row.itemsLine ?? '').map((name) => ({
      transactionId: row.id,
      name,
      amount: null,
    }));

  if (lines.length === 0) return [];

  const held = lines.map((line) => ({
    name: line.name,
    spent:
      line.amount === null ? null : Math.round(Math.abs(line.amount) * rate),
  }));

  const known = held.reduce((sum, one) => sum + (one.spent ?? 0), 0);
  const waiting = held.filter((one) => one.spent === null).length;

  const left = Math.max(0, whole - known);
  const each = waiting === 0 ? 0 : Math.floor(left / waiting);
  let spare = waiting === 0 ? 0 : left - each * waiting;

  return held.map((one) => {
    if (one.spent !== null) return { name: one.name, spent: one.spent };

    const extra = spare > 0 ? 1 : 0;
    spare -= extra;

    return { name: one.name, spent: each + extra };
  });
};

const gather = (lines: readonly Priced[], totals: Map<string, ItemTotal>) => {
  for (const line of lines) {
    const key = folded(line.name);
    const held = totals.get(key) ?? {
      key,
      name: line.name,
      count: 0,
      total: microsFromRaw(0),
    };

    totals.set(key, {
      ...held,
      count: held.count + 1,
      total: microsFromRaw(held.total - line.spent),
    });
  }
};

export const boughtItems = (
  rows: readonly CategoryRow[],
  links: readonly ItemLink[],
  baseCurrency: string,
): ItemTotal[] => {
  const byTransaction = new Map<string, ItemLink[]>();

  for (const link of links) {
    const held = byTransaction.get(link.transactionId) ?? [];
    held.push(link);
    byTransaction.set(link.transactionId, held);
  }

  const totals = new Map<string, ItemTotal>();

  for (const row of rows) {
    if (row.type !== 'expense') continue;

    gather(
      pricedLines(row, byTransaction.get(row.id) ?? [], baseCurrency),
      totals,
    );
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
        total: microsFromRaw(held.total + Math.round(each)),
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
