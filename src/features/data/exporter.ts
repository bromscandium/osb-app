import { eq } from 'drizzle-orm';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import {
  accountTypes,
  accounts,
  categories,
  currencies,
  DATABASE_NAME,
  db,
  payees,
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
import { nowIso } from '@/lib/time';
import { sqliteDirectory } from './staging';

const stamp = (): string => nowIso().slice(0, 19).replace(/[:T]/g, '-');

export const buildBundle = async (): Promise<ExportBundle> => {
  const [
    currencyRows,
    typeRows,
    accountRows,
    categoryRows,
    payeeRows,
    tagRows,
    transactionRows,
  ] = await Promise.all([
    db.select().from(currencies),
    db.select().from(accountTypes),
    db.select().from(accounts),
    db.select().from(categories),
    db.select().from(payees),
    db.select().from(tags),
    db.select().from(transactions),
  ]);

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
    payees: payeeRows.map((row) => ({ id: row.id, name: row.name })),
    tags: tagRows.map((row) => ({ id: row.id, name: row.name })),
    transactions: transactionRows.map((row) => ({
      id: row.id,
      type: row.type,
      amount: row.amount,
      currency: row.currency,
      fxRate: row.fxRate,
      occurredAt: row.occurredAt,
      accountId: row.accountId,
      counterAccountId: row.counterAccountId,
      categoryId: row.categoryId,
      payeeId: row.payeeId,
      note: row.note,
      status: row.status,
      source: row.source,
    })),
  };
};

const share = async (file: File, mimeType: string): Promise<void> => {
  if (!(await Sharing.isAvailableAsync())) return;
  await Sharing.shareAsync(file.uri, { mimeType });
};

export const exportJson = async (): Promise<string> => {
  const bundle = await buildBundle();
  const file = new File(Paths.cache, `osb-${stamp()}.json`);

  file.create({ overwrite: true });
  file.write(JSON.stringify(bundle, null, 2));
  await share(file, 'application/json');

  return file.uri;
};

export const exportCsv = async (): Promise<string> => {
  const rows = await db
    .select({
      occurredAt: transactions.occurredAt,
      type: transactions.type,
      amount: transactions.amount,
      currency: transactions.currency,
      accountName: accounts.name,
      categoryName: categories.name,
      payeeName: payees.name,
      note: transactions.note,
    })
    .from(transactions)
    .leftJoin(accounts, eq(transactions.accountId, accounts.id))
    .leftJoin(categories, eq(transactions.categoryId, categories.id))
    .leftJoin(payees, eq(transactions.payeeId, payees.id));

  const csvRows: CsvRow[] = rows.map((row) => ({
    date: row.occurredAt,
    type: row.type,
    amount: row.amount,
    currency: row.currency,
    account: row.accountName ?? '',
    counterAccount: '',
    category: row.categoryName ?? '',
    payee: row.payeeName ?? '',
    note: row.note ?? '',
  }));

  const file = new File(Paths.cache, `osb-${stamp()}.csv`);
  file.create({ overwrite: true });
  file.write(toCsv(csvRows));
  await share(file, 'text/csv');

  return file.uri;
};

export const exportBackup = async (): Promise<string> => {
  const source = new File(sqliteDirectory(), DATABASE_NAME);
  const target = new File(Paths.cache, `osb-${stamp()}.osb`);

  if (target.exists) target.delete();
  await source.copy(target);
  await share(target, 'application/octet-stream');

  return target.uri;
};
