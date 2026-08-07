import type { TranslationKey } from '@/lib/i18n/keys';

export interface ImportCounts {
  transactions: number;
  accounts: number;
  categories: number;
  skipped: number;
}

export interface ImportMessage {
  key: TranslationKey;
  values: Record<string, number>;
  skippedKey?: TranslationKey;
  skipped: number;
}

export const importMessage = (summary: ImportCounts): ImportMessage => ({
  key: 'data.imported',
  values: {
    transactions: summary.transactions,
    accounts: summary.accounts,
    categories: summary.categories,
  },
  skippedKey: summary.skipped > 0 ? 'data.importSkipped' : undefined,
  skipped: summary.skipped,
});
