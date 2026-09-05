import { transactionPageQuery } from '@/lib/db/repositories/transactions';
import { emptyFilter, type TransactionFilter } from './filter';

const WARM_ROWS = 15;

type WarmRows = Awaited<ReturnType<typeof transactionPageQuery>>;

let held: WarmRows | null = null;

export const restingFilter = (filter: TransactionFilter): boolean =>
  JSON.stringify(filter) === JSON.stringify(emptyFilter());

export const warmFirstPage = async (): Promise<void> => {
  try {
    held = await transactionPageQuery({
      filter: emptyFilter(),
      limit: WARM_ROWS,
    });
  } catch {
    held = null;
  }
};

export const warmedPage = (): WarmRows | null => held;
