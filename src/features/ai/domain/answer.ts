export interface SpendRow {
  name: string;
  total: number;
}

export interface LedgerDigest {
  from: string;
  to: string;
  baseCurrency: string;
  income: number;
  expense: number;
  byCategory: readonly SpendRow[];
  byPayee: readonly SpendRow[];
}

const TOP = 25;

const money = (value: number, currency: string): string =>
  `${value.toFixed(2)} ${currency}`;

export const digestText = (digest: LedgerDigest): string =>
  [
    `Period: ${digest.from} to ${digest.to}`,
    `Income: ${money(digest.income, digest.baseCurrency)}`,
    `Spending: ${money(digest.expense, digest.baseCurrency)}`,
    '',
    'Spending by category:',
    ...digest.byCategory
      .slice(0, TOP)
      .map((row) => `${row.name}: ${money(row.total, digest.baseCurrency)}`),
    '',
    'Spending by payee:',
    ...digest.byPayee
      .slice(0, TOP)
      .map((row) => `${row.name}: ${money(row.total, digest.baseCurrency)}`),
  ].join('\n');

export const answerSystem = (language: string): string =>
  [
    'You answer questions about one person’s own spending.',
    'You are given a summary of their ledger, already converted to one currency.',
    'Answer only from that summary. If it does not say, answer that it does not say.',
    'Never invent a figure. Keep it to a few sentences.',
    `Answer in the language with the code ${language}.`,
  ].join('\n');

export const answerPrompt = (digest: LedgerDigest, question: string): string =>
  [digestText(digest), '', `Question: ${question.trim()}`].join('\n');
