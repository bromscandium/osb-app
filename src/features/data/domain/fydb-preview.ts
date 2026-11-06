import { openDatabaseSync } from 'expo-sqlite';

import { ACTIVE_TRANSACTION, mapAccountGroup } from './fydb-mapping';
import { VOID_STATUS } from './fydb-rows';
import type { ImportPreview, PreviewAccount, PreviewType } from './import-plan';
import { DATABASE_DIRECTORY, IMPORT_FILE, stagedImport } from './staging';
import { readFydbBaseCurrency } from './fydb-base-currency';

export const readImportPreview = (
  fallbackCurrency: string,
): ImportPreview | null => {
  if (!stagedImport().exists) return null;

  const source = openDatabaseSync(IMPORT_FILE, {}, DATABASE_DIRECTORY);

  try {
    const accountFallback =
      readFydbBaseCurrency((sql) => source.getAllSync(sql)) ?? fallbackCurrency;
    const types: PreviewType[] = source
      .getAllSync<{
        accountTypeTableID: number;
        accountTypeName: string;
        accountingGroupID: number;
      }>('SELECT * FROM ACCOUNTTYPETABLE')
      .map((row) => ({
        key: row.accountTypeTableID,
        name: row.accountTypeName,
        group: mapAccountGroup(row.accountingGroupID),
      }));

    const counts = new Map<number, number>();
    for (const row of source.getAllSync<{ accountID: number; total: number }>(
      `SELECT accountID, count(*) AS total
         FROM TRANSACTIONSTABLE
         WHERE deletedTransaction = ${ACTIVE_TRANSACTION}
           AND (status IS NULL OR status <> ${VOID_STATUS})
         GROUP BY accountID`,
    )) {
      counts.set(row.accountID, row.total);
    }

    const accounts: PreviewAccount[] = source
      .getAllSync<{
        accountsTableID: number;
        accountName: string;
        accountTypeID: number;
        accountCurrency: string | null;
      }>('SELECT * FROM ACCOUNTSTABLE WHERE accountsTableID > 0')
      .map((row) => ({
        key: row.accountsTableID,
        name: row.accountName,
        typeKey: row.accountTypeID,
        currency: row.accountCurrency ?? accountFallback,
        transactions: counts.get(row.accountsTableID) ?? 0,
      }));

    return { types, accounts };
  } finally {
    source.closeSync();
  }
};
