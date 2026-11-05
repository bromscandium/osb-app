import { onTableChange } from '@/lib/db/changes';
import {
  tagNamesForQuery,
  transactionQuery,
} from '@/lib/db/repositories/transactions';

type Rows = Awaited<ReturnType<typeof transactionQuery>>;
type Tags = Awaited<ReturnType<typeof tagNamesForQuery>>;

const WATCHED = [
  'transactions',
  'transaction_tags',
  'categories',
  'items',
  'transaction_items',
];

interface Held {
  id: string;
  rows: Rows | null;
  tags: Tags | null;
}

let held: Held | null = null;
let stop: (() => void) | null = null;

export const forgetRow = (): void => {
  held = null;
  stop?.();
  stop = null;
};

const watch = (): void => {
  stop?.();

  stop = onTableChange((tables) => {
    if (WATCHED.some((table) => tables.has(table))) forgetRow();
  });
};

export const holdRow = (id: string, rows: Rows, tags: Tags | null): void => {
  held = { id, rows, tags };
  watch();
};

export const prefetchRow = (id: string): void => {
  held = { id, rows: null, tags: null };
  watch();

  void transactionQuery(id).then(
    (rows) => {
      if (held?.id === id) held.rows = rows;
    },
    () => undefined,
  );

  void tagNamesForQuery([id]).then(
    (tags) => {
      if (held?.id === id) held.tags = tags;
    },
    () => undefined,
  );
};

export const heldRow = (id: string): Rows | undefined =>
  held?.id === id ? (held.rows ?? undefined) : undefined;

export const heldTags = (id: string): Tags | undefined =>
  held?.id === id ? (held.tags ?? undefined) : undefined;
