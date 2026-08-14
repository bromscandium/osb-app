import { fromMicros, microsFromRaw } from '@/lib/money';
import { baseAmount } from '@/lib/money/base-amount';
import type { CategoryRow } from '@/features/calendar/domain/by-category';
import type { ToolCall } from './tools';

export interface ToolSettings {
  baseCurrency: string;
  uncategorised: string;
  today: string;
}

const MOST_ROWS = 20;

const money = (value: number, currency: string): string =>
  `${value.toFixed(2)} ${currency}`;

const within = (row: CategoryRow, call: ToolCall): boolean => {
  const day = row.occurredAt.slice(0, 10);

  if (call.from && day < call.from) return false;
  if (call.to && day > call.to) return false;

  return true;
};

const spending = (row: CategoryRow): boolean => row.type === 'expense';

const onAccount = (row: CategoryRow, call: ToolCall): boolean =>
  !call.account ||
  (row.accountName ?? '')
    .toLocaleLowerCase()
    .includes(call.account.toLocaleLowerCase());

const haystack = (row: CategoryRow): string =>
  [row.payeeName, row.categoryName, row.note]
    .filter(Boolean)
    .join(' ')
    .toLocaleLowerCase();

const searched = (
  rows: readonly CategoryRow[],
  call: ToolCall,
  settings: ToolSettings,
): string => {
  const needle = (call.text ?? '').toLocaleLowerCase();

  if (!needle) return 'searchTransactions needs a text to look for.';

  const found = rows
    .filter(
      (row) =>
        within(row, call) &&
        onAccount(row, call) &&
        haystack(row).includes(needle),
    )
    .map((row) => ({
      when: row.occurredAt.slice(0, 10),
      name: row.payeeName ?? row.categoryName ?? row.note ?? '—',
      value: fromMicros(baseAmount(row, settings.baseCurrency)),
    }));

  const total = found.reduce((sum, row) => sum + row.value, 0);

  return [
    `Found ${found.length} matching "${call.text}", totalling ${money(total, settings.baseCurrency)}.`,
    ...found
      .slice(0, MOST_ROWS)
      .map(
        (row) =>
          `${row.when} ${row.name}: ${money(row.value, settings.baseCurrency)}`,
      ),
  ].join('\n');
};

const byCategory = (
  rows: readonly CategoryRow[],
  call: ToolCall,
  settings: ToolSettings,
): string => {
  const totals = new Map<string, number>();

  for (const row of rows) {
    if (!spending(row) || !within(row, call) || !onAccount(row, call)) continue;

    const name = row.categoryName ?? settings.uncategorised;
    const value = Math.abs(fromMicros(baseAmount(row, settings.baseCurrency)));

    totals.set(name, (totals.get(name) ?? 0) + value);
  }

  const ranked = [...totals].sort(([, a], [, b]) => b - a);

  if (ranked.length === 0) return 'No spending in that period.';

  return ranked
    .map(([name, total]) => `${name}: ${money(total, settings.baseCurrency)}`)
    .join('\n');
};

const byAccount = (
  rows: readonly CategoryRow[],
  call: ToolCall,
  settings: ToolSettings,
): string => {
  const totals = new Map<string, number>();

  for (const row of rows) {
    if (!spending(row) || !within(row, call)) continue;

    const name = row.accountName ?? settings.uncategorised;
    const value = Math.abs(fromMicros(baseAmount(row, settings.baseCurrency)));

    totals.set(name, (totals.get(name) ?? 0) + value);
  }

  const ranked = [...totals].sort(([, a], [, b]) => b - a);

  if (ranked.length === 0) return 'No spending in that period.';

  return ranked
    .map(([name, total]) => `${name}: ${money(total, settings.baseCurrency)}`)
    .join('\n');
};

export interface BalanceRow {
  name: string;
  currency: string;
  balance: number;
}

const balances = (rows: readonly BalanceRow[]): string =>
  rows.length === 0
    ? 'No accounts.'
    : rows
        .map(
          (row) =>
            `${row.name}: ${money(fromMicros(microsFromRaw(row.balance)), row.currency)}`,
        )
        .join('\n');

/**
 * The answer a tool gives back, written for a model to read. Every figure here
 * came out of the ledger, which is the point: the model is told what is true
 * rather than asked to work it out from a heap of rows.
 */
export const runTool = (
  call: ToolCall,
  rows: readonly CategoryRow[],
  accounts: readonly BalanceRow[],
  settings: ToolSettings,
): string => {
  switch (call.tool) {
    case 'searchTransactions':
      return searched(rows, call, settings);
    case 'spendingByCategory':
      return byCategory(rows, call, settings);
    case 'spendingByAccount':
      return byAccount(rows, call, settings);
    case 'accountBalances':
      return balances(accounts);
  }
};
