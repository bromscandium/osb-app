import { eq, sql } from 'drizzle-orm';
import { File, Paths } from 'expo-file-system';

import {
  accountTypes,
  accounts,
  categories,
  currencies,
  db,
  snapshotLedger,
  items,
  transactionItems,
  tags,
  transactions,
} from '@/lib/db';
import {
  EXPORT_FORMAT,
  EXPORT_VERSION,
  toCsv,
  type CsvRow,
  type ExportBundle,
} from './export-format';
import {
  deliver,
  type ExportDestination,
  type ExportOutcome,
} from './destination';
import { nowIso } from '@/lib/time';

const stamp = (): string => nowIso().slice(0, 19).replace(/[:T]/g, '-');

export const buildBundle = async (): Promise<ExportBundle> => {
  const [
    currencyRows,
    typeRows,
    accountRows,
    categoryRows,
    itemRows,
    linkRows,
    tagRows,
    transactionRows,
  ] = await Promise.all([
    db.select().from(currencies),
    db.select().from(accountTypes),
    db.select().from(accounts),
    db.select().from(categories),
    db.select().from(items),
    db.select().from(transactionItems),
    db.select().from(tags),
    db.select().from(transactions),
  ]);

  const linksFor = new Map<string, string[]>();

  for (const link of linkRows) {
    const held = linksFor.get(link.transactionId) ?? [];
    held.push(link.itemId);
    linksFor.set(link.transactionId, held);
  }

  return {
    format: EXPORT_FORMAT,
    version: EXPORT_VERSION,
    exportedAt: nowIso(),
    currencies: currencyRows.map((row) => ({
      code: row.code,
      name: row.name,
      decimals: row.decimals,
    })),
    accountTypes: typeRows.map((row) => ({
      id: row.id,
      name: row.name,
      group: row.group,
    })),
    accounts: accountRows.map((row) => ({
      id: row.id,
      name: row.name,
      typeId: row.typeId,
      currency: row.currency,
      openingBalance: row.openingBalance,
    })),
    categories: categoryRows.map((row) => ({
      id: row.id,
      name: row.name,
      kind: row.kind,
      parentId: row.parentId,
    })),
    items: itemRows.map((row) => ({
      id: row.id,
      name: row.name,
      amount: row.amount,
    })),
    tags: tagRows.map((row) => ({ id: row.id, name: row.name })),
    transactions: transactionRows.map((row) => ({
      id: row.id,
      type: row.type,
      amount: row.amount,
      currency: row.currency,
      fxRate: row.fxRate,
      fee: row.fee,
      feeCurrency: row.feeCurrency,
      occurredAt: row.occurredAt,
      accountId: row.accountId,
      counterAccountId: row.counterAccountId,
      categoryId: row.categoryId,
      itemIds: linksFor.get(row.id) ?? [],
      note: row.note,
      status: row.status,
      source: row.source,
    })),
  };
};

export const exportJson = async (
  destination: ExportDestination,
): Promise<ExportOutcome> => {
  const bundle = await buildBundle();
  const file = new File(Paths.cache, `osb-${stamp()}.json`);

  file.create({ overwrite: true });
  file.writeSync(JSON.stringify(bundle, null, 2));

  return deliver(file, 'application/json', destination);
};

export const exportCsv = async (
  destination: ExportDestination,
): Promise<ExportOutcome> => {
  const rows = await db
    .select({
      occurredAt: transactions.occurredAt,
      type: transactions.type,
      amount: transactions.amount,
      currency: transactions.currency,
      accountName: accounts.name,
      categoryName: categories.name,
      itemsLine: sql<string | null>`(
        SELECT group_concat(name, ', ')
        FROM (
          SELECT i.name AS name
          FROM transaction_items ti
          JOIN items i ON i.id = ti.item_id
          WHERE ti.transaction_id = ${transactions.id}
          ORDER BY ti.sort_order
        )
      )`,
      note: transactions.note,
      fee: transactions.fee,
      feeCurrency: transactions.feeCurrency,
    })
    .from(transactions)
    .leftJoin(accounts, eq(transactions.accountId, accounts.id))
    .leftJoin(categories, eq(transactions.categoryId, categories.id));

  const csvRows: CsvRow[] = rows.map((row) => ({
    date: row.occurredAt,
    type: row.type,
    amount: row.amount,
    currency: row.currency,
    account: row.accountName ?? '',
    counterAccount: '',
    category: row.categoryName ?? '',
    payee: row.itemsLine ?? '',
    note: row.note ?? '',
    fee: row.fee,
    feeCurrency: row.feeCurrency ?? '',
  }));

  const file = new File(Paths.cache, `osb-${stamp()}.csv`);
  file.create({ overwrite: true });
  file.writeSync(toCsv(csvRows));

  return deliver(file, 'text/csv', destination);
};

export const exportBackup = async (
  destination: ExportDestination,
): Promise<ExportOutcome> => {
  const target = new File(Paths.cache, `osb-${stamp()}.osb`);

  if (target.exists) target.delete();
  await snapshotLedger(target.uri);

  return deliver(target, 'application/octet-stream', destination);
};
