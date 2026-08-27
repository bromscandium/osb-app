import type { TranslationKey } from '@/lib/i18n/keys';
import type { TransactionType } from '@/lib/db/schema/transactions';

export type SectionKind = Extract<
  TransactionType,
  'expense' | 'income' | 'transfer'
>;

export interface KindSection<Row> {
  kind: SectionKind;
  titleKey: TranslationKey;
  rows: Row[];
}

const TITLES: Record<SectionKind, TranslationKey> = {
  expense: 'transactions.type.expense',
  income: 'transactions.type.income',
  transfer: 'transactions.type.transfer',
};

export const SECTION_KINDS: SectionKind[] = ['expense', 'income', 'transfer'];

export interface KindSectionSettings {
  includeTransfers?: boolean;
  keepEmpty?: boolean;
}

export const groupByKind = <Row extends { type: TransactionType }>(
  rows: readonly Row[],
  { includeTransfers = true, keepEmpty = false }: KindSectionSettings = {},
): KindSection<Row>[] => {
  const kinds = includeTransfers
    ? SECTION_KINDS
    : SECTION_KINDS.filter((kind) => kind !== 'transfer');

  return kinds
    .map((kind) => ({
      kind,
      titleKey: TITLES[kind],
      rows: rows.filter((row) => row.type === kind),
    }))
    .filter((section) => keepEmpty || section.rows.length > 0);
};

export const isSectionKind = (type: TransactionType): type is SectionKind =>
  (SECTION_KINDS as TransactionType[]).includes(type);
