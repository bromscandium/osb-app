import { onTableChange } from '@/lib/db/changes';
import { transactionPageQuery } from '@/lib/db/repositories/transactions';
import { emptyFilter, type TransactionFilter } from './filter';

const WARM_ROWS = 15;
const WATCHED = [
  'transactions',
  'accounts',
  'categories',
  'items',
  'transaction_items',
  'transaction_tags',
  'tags',
];

type WarmRows = Awaited<ReturnType<typeof transactionPageQuery>>;

let held: WarmRows | null = null;
let stop: (() => void) | null = null;

const forget = (): void => {
  held = null;
  stop?.();
  stop = null;
};

export const restingFilter = (filter: TransactionFilter): boolean =>
  JSON.stringify(filter) === JSON.stringify(emptyFilter());

export const warmFirstPage = async (): Promise<void> => {
  try {
    held = await transactionPageQuery({
      filter: emptyFilter(),
      limit: WARM_ROWS,
    });

    stop = onTableChange((tables) => {
      if (WATCHED.some((table) => tables.has(table))) forget();
    });
  } catch {
    forget();
  }
};

export const warmedPage = (): WarmRows | null => {
  const rows = held;
  forget();

  return rows;
};
