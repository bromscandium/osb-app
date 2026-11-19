import { fromMicros, microsFromRaw } from '@/lib/money';
import { baseAmount } from '@/lib/money/base-amount';
import type { CategoryRow } from '@/features/calendar/domain/by-category';
import {
  cashFlow,
  netWorthOverTime,
} from '@/features/reports/domain/cash-flow';
import { highlightsOf } from '@/features/reports/domain/highlights';
import type { Grouping, ToolCall } from './tools';
import { walletFlow } from './wallet-flow';

export interface ToolSettings {
  baseCurrency: string;
  uncategorised: string;
  today: string;
}

export interface BalanceRow {
  id?: string;
  name: string;
  currency: string;
  balance: number;
}

export interface BudgetRow {
  name: string;
  limit: number;
  spent: number;
}

export interface DueRow {
  name: string;
  when: string;
  amount: number;
  currency: string;
}

export interface ScheduleRow {
  id: string;
  name: string;
  amount: number;
  type: 'expense' | 'income';
  currency: string;
  frequency: string;
  accountName: string | null;
  categoryName: string | null;
}

export interface ToolAnswer {
  text: string;
  cited: readonly string[];
}

export interface Ledger {
  rows: readonly CategoryRow[];
  drafts: readonly CategoryRow[];
  capped: boolean;
  accounts: readonly BalanceRow[];
  budgets: readonly BudgetRow[];
  due: readonly DueRow[];
  schedules: readonly ScheduleRow[];
  labels: { categories: readonly string[]; tags: readonly string[] };
  look: { theme: string; accent: string; saturation: string; surface: string };
  rates: Readonly<Record<string, number>>;
  tags: Readonly<Record<string, readonly string[]>>;
}

const MOST_ROWS = 20;
const MOST_CITED = 50;
const DAY_MS = 86_400_000;

const CAPPED =
  'Only the most recent transactions were read, so older ones are missing.';

const money = (value: number, currency: string): string =>
  `${value.toFixed(2)} ${currency}`;

const within = (row: CategoryRow, call: ToolCall): boolean => {
  const day = row.occurredAt.slice(0, 10);

  if (call.from && day < call.from) return false;
  if (call.to && day > call.to) return false;

  return true;
};

export const thisMonthUnlessSet = (call: ToolCall, today: string): ToolCall =>
  call.from || call.to
    ? call
    : { ...call, from: `${today.slice(0, 7)}-01`, to: today };

const spending = (row: CategoryRow): boolean => row.type === 'expense';

const onAccount = (row: CategoryRow, call: ToolCall): boolean =>
  !call.account ||
  (row.accountName ?? '')
    .toLocaleLowerCase()
    .includes(call.account.toLocaleLowerCase());

export const haystack = (row: CategoryRow): string =>
  [row.itemsLine, row.categoryName, row.note]
    .filter(Boolean)
    .join(' ')
    .toLocaleLowerCase();

const ranked = (totals: Map<string, number>, currency: string): string => {
  const rows = [...totals].sort(([, a], [, b]) => b - a);

  if (rows.length === 0) return 'Nothing in that period.';

  return rows
    .slice(0, MOST_ROWS)
    .map(([name, total]) => `${name}: ${money(total, currency)}`)
    .join('\n');
};

const namesFor = (
  row: CategoryRow,
  by: Grouping,
  ledger: Ledger,
  settings: ToolSettings,
): readonly string[] => {
  if (by === 'account') return [row.accountName ?? settings.uncategorised];
  if (by === 'payee') return [row.itemsLine ?? settings.uncategorised];
  if (by === 'tag') {
    const tags = ledger.tags[row.id] ?? [];

    return tags.length > 0 ? tags : [settings.uncategorised];
  }

  return [row.categoryName ?? settings.uncategorised];
};

const biggest = (
  call: ToolCall,
  ledger: Ledger,
  settings: ToolSettings,
): ToolAnswer => {
  const matching = ledger.rows.filter(
    (row) => spending(row) && within(row, call) && onAccount(row, call),
  );

  const found = matching
    .map((row) => ({
      id: row.id,
      when: row.occurredAt.slice(0, 10),
      name: row.itemsLine ?? row.categoryName ?? row.note ?? '—',
      value: Math.abs(fromMicros(baseAmount(row, settings.baseCurrency))),
    }))
    .sort((one, other) => other.value - one.value)
    .slice(0, MOST_ROWS);

  if (found.length === 0) {
    return { text: 'No spending in that period.', cited: [] };
  }

  return {
    text: [
      `The ${found.length} biggest purchases, largest first.`,
      ...(ledger.capped ? [CAPPED] : []),
      ...found.map(
        (row) =>
          `${row.when} ${row.name}: ${money(row.value, settings.baseCurrency)}`,
      ),
    ].join('\n'),
    cited: found.map((row) => row.id),
  };
};

const searched = (
  call: ToolCall,
  ledger: Ledger,
  settings: ToolSettings,
): ToolAnswer => {
  const needle = (call.text ?? '').toLocaleLowerCase();
  const span = needle ? call : thisMonthUnlessSet(call, settings.today);

  const matching = ledger.rows.filter(
    (row) =>
      within(row, span) &&
      onAccount(row, call) &&
      (!needle || haystack(row).includes(needle)),
  );

  const found = matching.map((row) => ({
    when: row.occurredAt.slice(0, 10),
    name: row.itemsLine ?? row.categoryName ?? row.note ?? '—',
    value: fromMicros(baseAmount(row, settings.baseCurrency)),
  }));

  const total = found.reduce((sum, row) => sum + row.value, 0);

  return {
    text: [
      `Found ${found.length} ${needle ? `matching "${call.text}"` : 'transactions'}, totalling ${money(total, settings.baseCurrency)}.`,
      ...(ledger.capped ? [CAPPED] : []),
      ...found
        .slice(0, MOST_ROWS)
        .map(
          (row) =>
            `${row.when} ${row.name}: ${money(row.value, settings.baseCurrency)}`,
        ),
    ].join('\n'),
    cited: matching.slice(0, MOST_CITED).map((row) => row.id),
  };
};

const grouped = (
  call: ToolCall,
  ledger: Ledger,
  settings: ToolSettings,
): string => {
  const totals = new Map<string, number>();

  for (const row of ledger.rows) {
    if (!spending(row) || !within(row, call) || !onAccount(row, call)) continue;

    const value = Math.abs(fromMicros(baseAmount(row, settings.baseCurrency)));

    for (const name of namesFor(row, call.groupBy, ledger, settings)) {
      totals.set(name, (totals.get(name) ?? 0) + value);
    }
  }

  return ranked(totals, settings.baseCurrency);
};

const budgets = (ledger: Ledger, settings: ToolSettings): string =>
  ledger.budgets.length === 0
    ? 'No budgets set.'
    : ledger.budgets
        .map((budget) => {
          const spent = Math.abs(fromMicros(microsFromRaw(budget.spent)));
          const limit = fromMicros(microsFromRaw(budget.limit));
          const left = limit - spent;

          return `${budget.name}: ${money(spent, settings.baseCurrency)} of ${money(limit, settings.baseCurrency)}, ${
            left >= 0
              ? `${money(left, settings.baseCurrency)} left`
              : `${money(-left, settings.baseCurrency)} over`
          }`;
        })
        .join('\n');

const compared = (
  call: ToolCall,
  ledger: Ledger,
  settings: ToolSettings,
): string => {
  const from = call.from ?? settings.today;
  const to = call.to ?? settings.today;
  const span = Math.max(DAY_MS, Date.parse(to) - Date.parse(from));

  const inRange = (row: CategoryRow, start: number, end: number): boolean => {
    const at = Date.parse(row.occurredAt);

    return at >= start && at <= end;
  };

  const now = ledger.rows.filter((row) =>
    inRange(row, Date.parse(from), Date.parse(to)),
  );
  const before = ledger.rows.filter((row) =>
    inRange(row, Date.parse(from) - span, Date.parse(from)),
  );

  const result = highlightsOf(now, before, settings.baseCurrency, {
    uncategorised: settings.uncategorised,
    unnamed: settings.uncategorised,
  });

  const change = fromMicros(result.change);
  const earlier = Math.abs(fromMicros(result.spentBefore));
  const share =
    earlier > 0 ? ` (${Math.round((Math.abs(change) / earlier) * 100)}%)` : '';

  return [
    `Spent ${money(Math.abs(fromMicros(result.spent)), settings.baseCurrency)} from ${from} to ${to}.`,
    `The period before: ${money(Math.abs(fromMicros(result.spentBefore)), settings.baseCurrency)}.`,
    change < 0
      ? `That is ${money(Math.abs(change), settings.baseCurrency)}${share} more.`
      : `That is ${money(change, settings.baseCurrency)}${share} less.`,
  ].join('\n');
};

const due = (
  call: ToolCall,
  ledger: Ledger,
  settings: ToolSettings,
): string => {
  const days = call.days ?? 7;
  const until = Date.parse(settings.today) + days * DAY_MS;

  const rows = ledger.due
    .filter((row) => Date.parse(row.when) <= until)
    .sort((a, b) => a.when.localeCompare(b.when));

  return rows.length === 0
    ? `Nothing due in the next ${days} days.`
    : rows
        .map(
          (row) =>
            `${row.when.slice(0, 10)} ${row.name}: ${money(fromMicros(microsFromRaw(row.amount)), row.currency)}`,
        )
        .join('\n');
};

const worth = (
  call: ToolCall,
  ledger: Ledger,
  settings: ToolSettings,
): string => {
  const points = netWorthOverTime(
    ledger.rows.filter((row) => within(row, call)),
    settings.baseCurrency,
  );

  return points.length === 0
    ? 'Nothing to add up.'
    : points
        .map(
          (point) =>
            `${point.month}: ${money(fromMicros(point.total), settings.baseCurrency)}`,
        )
        .join('\n');
};

const flow = (
  call: ToolCall,
  ledger: Ledger,
  settings: ToolSettings,
): string => {
  const months = cashFlow(
    ledger.rows.filter((row) => within(row, call)),
    settings.baseCurrency,
  );

  return months.length === 0
    ? 'Nothing in that period.'
    : months
        .map(
          (month) =>
            `${month.month}: in ${money(fromMicros(month.earned), settings.baseCurrency)}, out ${money(fromMicros(month.spent), settings.baseCurrency)}, net ${money(fromMicros(month.net), settings.baseCurrency)}`,
        )
        .join('\n');
};

const rate = (
  call: ToolCall,
  ledger: Ledger,
  settings: ToolSettings,
): string => {
  const wanted = (call.text ?? '').toUpperCase();

  if (!wanted) return 'exchangeRate needs a currency code.';

  const value = ledger.rates[wanted];

  return value === undefined
    ? `No rate held for ${wanted}.`
    : `1 ${settings.baseCurrency} = ${value.toFixed(4)} ${wanted}`;
};

const proposed = (
  call: ToolCall,
  ledger: Ledger,
  settings: ToolSettings,
): string => {
  if (call.tool === 'setBudget') {
    if (!call.category || call.amount === null) {
      return 'setBudget needs a category and an amount.';
    }

    return `Ready to limit ${call.category} to ${money(call.amount, settings.baseCurrency)} a month. Say so and it will be proposed for confirmation.`;
  }

  if (!call.text || !call.category) {
    return 'categorise needs a word to match and a category.';
  }

  const touched = ledger.rows.filter((row) =>
    haystack(row).includes(call.text!.toLocaleLowerCase()),
  ).length;

  return `${touched} transactions match "${call.text}". Moving them to ${call.category} will be proposed for confirmation.`;
};

const waiting = (ledger: Ledger, settings: ToolSettings): ToolAnswer => {
  if (ledger.drafts.length === 0) return { text: 'No drafts.', cited: [] };

  return {
    text: [
      `${ledger.drafts.length} drafts.`,
      ...ledger.drafts
        .slice(0, MOST_ROWS)
        .map(
          (row) =>
            `${row.occurredAt.slice(0, 10)} ${row.itemsLine ?? row.categoryName ?? row.note ?? '—'} · ${row.categoryName ?? settings.uncategorised} · ${row.accountName ?? '—'}: ${money(fromMicros(baseAmount(row, settings.baseCurrency)), settings.baseCurrency)}`,
        ),
    ].join('\n'),
    cited: ledger.drafts.slice(0, MOST_CITED).map((row) => row.id),
  };
};

export const runTool = (
  call: ToolCall,
  ledger: Ledger,
  settings: ToolSettings,
): ToolAnswer => {
  if (call.tool === 'searchTransactions')
    return searched(call, ledger, settings);

  if (call.tool === 'largestTransactions')
    return biggest(call, ledger, settings);

  if (call.tool === 'listDrafts') return waiting(ledger, settings);

  return { text: spoken(call, ledger, settings), cited: [] };
};

const balances = (ledger: Ledger): string =>
  ledger.accounts.length === 0
    ? 'No accounts.'
    : ledger.accounts
        .map(
          (row) =>
            `${row.name}: ${money(fromMicros(microsFromRaw(row.balance)), row.currency)}`,
        )
        .join('\n');

const onCard = (): string => 'Shown to the person as a card to apply.';

type Speaker = (
  call: ToolCall,
  ledger: Ledger,
  settings: ToolSettings,
) => string;

const SPEAKERS: Record<ToolCall['tool'], Speaker> = {
  searchTransactions: (call, ledger, settings) =>
    searched(call, ledger, settings).text,
  largestTransactions: (call, ledger, settings) =>
    biggest(call, ledger, settings).text,
  spendingBy: grouped,
  accountBalances: (_call, ledger) => balances(ledger),
  budgetStatus: (_call, ledger, settings) => budgets(ledger, settings),
  comparePeriods: compared,
  upcoming: due,
  netWorth: worth,
  cashFlow: flow,
  exchangeRate: rate,
  categorise: proposed,
  setBudget: proposed,
  listDrafts: (_call, ledger, settings) => waiting(ledger, settings).text,
  postDrafts: onCard,
  newRecurring: onCard,
  editRecurring: onCard,
  editAccount: onCard,
  editCategory: onCard,
  editTag: onCard,
  addTransfer: onCard,
  splitItems: onCard,
  addNote: onCard,
  editTransaction: onCard,
  setAppearance: onCard,
  walletFlow,
};

const spoken = (
  call: ToolCall,
  ledger: Ledger,
  settings: ToolSettings,
): string => SPEAKERS[call.tool](call, ledger, settings);
