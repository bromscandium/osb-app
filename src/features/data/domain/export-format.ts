import { fromMicros, microsFromRaw } from '@/lib/money';

export const EXPORT_FORMAT = 'osb-export';
export const EXPORT_VERSION = 1;

export interface ExportBundle {
  format: typeof EXPORT_FORMAT;
  version: number;
  exportedAt: string;
  currencies: { code: string; name: string; decimals: number }[];
  accountTypes: { id: string; name: string; group: string }[];
  accounts: {
    id: string;
    name: string;
    typeId: string;
    currency: string;
    openingBalance: number;
  }[];
  categories: {
    id: string;
    name: string;
    kind: string;
    parentId: string | null;
  }[];
  items: { id: string; name: string; amount: number | null }[];
  tags: { id: string; name: string }[];
  transactions: {
    id: string;
    type: string;
    amount: number;
    currency: string;
    fxRate: number;
    fee: number | null;
    feeCurrency: string | null;
    occurredAt: string;
    accountId: string;
    counterAccountId: string | null;
    categoryId: string | null;
    itemIds: string[];
    note: string | null;
    status: string;
    source: string;
  }[];
}

export const isExportBundle = (value: unknown): value is ExportBundle => {
  if (typeof value !== 'object' || value === null) return false;
  const bundle = value as Partial<ExportBundle>;

  return (
    bundle.format === EXPORT_FORMAT &&
    typeof bundle.version === 'number' &&
    Array.isArray(bundle.transactions) &&
    Array.isArray(bundle.accounts)
  );
};

export const CSV_COLUMNS = [
  'date',
  'type',
  'amount',
  'currency',
  'account',
  'counter_account',
  'category',
  'payee',
  'note',
  'fee',
  'fee_currency',
] as const;

export interface CsvRow {
  date: string;
  type: string;
  amount: number;
  currency: string;
  account: string;
  counterAccount: string;
  category: string;
  payee: string;
  note: string;
  fee: number | null;
  feeCurrency: string;
}

const escapeCell = (value: string): string =>
  /[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;

export const toCsv = (rows: readonly CsvRow[]): string => {
  const lines = [CSV_COLUMNS.join(',')];

  for (const row of rows) {
    lines.push(
      [
        row.date,
        row.type,
        fromMicros(microsFromRaw(row.amount)).toFixed(2),
        row.currency,
        row.account,
        row.counterAccount,
        row.category,
        row.payee,
        row.note,
        row.fee === null ? '' : fromMicros(microsFromRaw(row.fee)).toFixed(2),
        row.fee === null ? '' : row.feeCurrency,
      ]
        .map(escapeCell)
        .join(','),
    );
  }

  return `${lines.join('\n')}\n`;
};

const quotedStep = (
  line: string,
  index: number,
): { text: string; step: number; closes: boolean } => {
  const char = line[index] ?? '';

  if (char !== '"') return { text: char, step: 1, closes: false };
  if (line[index + 1] === '"') return { text: '"', step: 2, closes: false };

  return { text: '', step: 1, closes: true };
};

export const parseCsvLine = (line: string): string[] => {
  const cells: string[] = [];
  let cell = '';
  let quoted = false;
  let index = 0;

  while (index < line.length) {
    if (quoted) {
      const read = quotedStep(line, index);
      cell += read.text;
      quoted = !read.closes;
      index += read.step;
      continue;
    }

    const char = line[index];
    index += 1;

    if (char === '"') quoted = true;
    else if (char === ',') {
      cells.push(cell);
      cell = '';
    } else cell += char ?? '';
  }

  cells.push(cell);
  return cells;
};
