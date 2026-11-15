import { onTableChange } from '@/lib/db/changes';
import {
  accountFacesQuery,
  balancesAfterQuery,
} from '@/lib/db/repositories/accounts';
import { itemsForQuery } from '@/lib/db/repositories/items';
import { tagIdsForTransaction } from '@/lib/db/repositories/tags';
import {
  splitGroupQuery,
  tagNamesForQuery,
  transactionQuery,
  transactionSummaryQuery,
} from '@/lib/db/repositories/transactions';
import { ledgerPointOf, ownAccountIds } from './view-details';

type Rows = Awaited<ReturnType<typeof transactionQuery>>;
type Tags = Awaited<ReturnType<typeof tagNamesForQuery>>;
type Lines = Awaited<ReturnType<typeof itemsForQuery>>;
type Siblings = Awaited<ReturnType<typeof splitGroupQuery>>;
type Faces = Awaited<ReturnType<typeof accountFacesQuery>>;
type Balances = Awaited<ReturnType<typeof balancesAfterQuery>>;
type Summary = Awaited<ReturnType<typeof transactionSummaryQuery>>;

const WATCHED = [
  'transactions',
  'transaction_tags',
  'categories',
  'items',
  'transaction_items',
  'accounts',
];

interface Held {
  id: string;
  rows?: Rows;
  tags?: Tags;
  lines?: Lines;
  siblings?: Siblings;
  faces?: Faces;
  balances?: Balances;
  tagIds?: string[];
}

let held: Held | null = null;
let summary: Summary | undefined;
let stop: (() => void) | null = null;

export const forgetRow = (): void => {
  held = null;
  summary = undefined;
  stop?.();
  stop = null;
};

const watch = (): void => {
  if (stop) return;

  stop = onTableChange((tables) => {
    if (WATCHED.some((table) => tables.has(table))) forgetRow();
  });
};

const mine = (id: string): Held | null => (held?.id === id ? held : null);

const keep = (id: string, part: Partial<Held>): void => {
  const current = mine(id);
  if (current) Object.assign(current, part);
};

export const holdRow = (id: string, rows: Rows, tags: Tags | null): void => {
  if (!mine(id)) held = { id };

  keep(id, { rows, tags: tags ?? undefined });
  watch();
};

const fillAround = async (id: string, rows: Rows): Promise<void> => {
  const row = rows[0];
  if (!row) return;

  const ids = ownAccountIds(row);
  const [faces, balances, siblings] = await Promise.all([
    accountFacesQuery(ids),
    row.status === 'accepted'
      ? balancesAfterQuery(ids, ledgerPointOf(row))
      : Promise.resolve(undefined),
    row.splitGroupId
      ? splitGroupQuery(row.splitGroupId)
      : Promise.resolve(undefined),
  ]);

  keep(id, { faces, balances, siblings });
};

export const prefetchRow = async (id: string): Promise<void> => {
  held = { id };
  watch();

  try {
    const [rows, tags, lines] = await Promise.all([
      transactionQuery(id),
      tagNamesForQuery([id]),
      itemsForQuery([id]),
    ]);

    keep(id, { rows, tags, lines });
    await fillAround(id, rows);
  } catch {
    return;
  }
};

export const prefetchEdit = async (id: string): Promise<void> => {
  watch();

  try {
    const [tagIds, past] = await Promise.all([
      mine(id)?.tagIds ?? tagIdsForTransaction(id),
      summary ?? transactionSummaryQuery(),
    ]);

    keep(id, { tagIds });
    summary = past;
  } catch {
    return;
  }
};

export const heldRow = (id: string): Rows | undefined => mine(id)?.rows;
export const heldTags = (id: string): Tags | undefined => mine(id)?.tags;
export const heldLines = (id: string): Lines | undefined => mine(id)?.lines;
export const heldSiblings = (id: string): Siblings | undefined =>
  mine(id)?.siblings;
export const heldFaces = (id: string): Faces | undefined => mine(id)?.faces;
export const heldBalances = (id: string): Balances | undefined =>
  mine(id)?.balances;
export const heldTagIds = (id: string): string[] | undefined =>
  mine(id)?.tagIds;
export const heldSummary = (): Summary | undefined => summary;
