export interface SpendRow {
  name: string;
  total: number;
}

export interface MatchedRow {
  name: string;
  total: number;
  occurredAt: string;
}

export interface Matched {
  words: readonly string[];
  count: number;
  total: number;
  rows: readonly MatchedRow[];
}

export interface LedgerDigest {
  from: string;
  to: string;
  baseCurrency: string;
  income: number;
  expense: number;
  byCategory: readonly SpendRow[];
  byPayee: readonly SpendRow[];
  matched?: Matched;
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
    ...(digest.matched && digest.matched.words.length > 0
      ? [
          '',
          `Transactions matching the question (${digest.matched.words.join(', ')}):`,
          `Found ${digest.matched.count}, totalling ${money(digest.matched.total, digest.baseCurrency)}`,
          ...digest.matched.rows.map(
            (row) =>
              `${row.occurredAt} ${row.name}: ${money(row.total, digest.baseCurrency)}`,
          ),
        ]
      : []),
  ].join('\n');

export const answerSystem = (language: string): string =>
  [
    'You answer questions about one person’s own spending.',
    'You are given a summary of their ledger, already converted to one currency.',
    'Answer only from that summary. If it does not say, answer that it does not say.',
    'When the summary lists transactions matching the question, they are the answer to it: count them and add them up rather than reading the category totals.',
    'Never invent a figure. Keep it to a few sentences.',
    `Answer in the language with the code ${language}.`,
  ].join('\n');

export const answerPrompt = (digest: LedgerDigest, question: string): string =>
  [digestText(digest), '', `Question: ${question.trim()}`].join('\n');
