export const toolNames = [
  'searchTransactions',
  'largestTransactions',
  'spendingBy',
  'accountBalances',
  'budgetStatus',
  'comparePeriods',
  'upcoming',
  'netWorth',
  'cashFlow',
  'exchangeRate',
  'categorise',
  'setBudget',
] as const;

export const groupings = ['category', 'account', 'payee', 'tag'] as const;
export type Grouping = (typeof groupings)[number];

export type ToolName = (typeof toolNames)[number];

export interface ToolSpec {
  name: ToolName;
  purpose: string;
  params: string;
}

export const TOOLS: readonly ToolSpec[] = [
  {
    name: 'searchTransactions',
    purpose:
      'Find transactions whose payee, note or category contains a word, or every transaction in the period when no word is given. Returns how many, each one and their total.',
    params:
      '{"text": "pizza", "from": "2026-01-01", "to": "2026-12-31", "account": "Monobank"}',
  },
  {
    name: 'largestTransactions',
    purpose:
      'The biggest single purchases, largest first. Takes no word to match, so use it whenever the question is about the largest, dearest or biggest spending itself.',
    params: '{"from": "2026-01-01", "to": "2026-12-31", "account": "Cash"}',
  },
  {
    name: 'spendingBy',
    purpose:
      'Total spending grouped by category, account, payee or tag, largest first.',
    params:
      '{"groupBy": "payee", "from": "2026-08-01", "to": "2026-08-31", "account": "Cash"}',
  },
  {
    name: 'accountBalances',
    purpose: 'What every account holds right now, in its own currency.',
    params: '{}',
  },
  {
    name: 'budgetStatus',
    purpose:
      'Every budget: its limit, what is spent against it and what is left.',
    params: '{}',
  },
  {
    name: 'comparePeriods',
    purpose:
      'Spending over a period against the period of the same length before it.',
    params: '{"from": "2026-08-01", "to": "2026-08-31"}',
  },
  {
    name: 'upcoming',
    purpose: 'Recurring payments due within so many days.',
    params: '{"days": 7}',
  },
  {
    name: 'netWorth',
    purpose: 'What everything was worth at the end of each month.',
    params: '{"from": "2026-01-01", "to": "2026-12-31"}',
  },
  {
    name: 'cashFlow',
    purpose: 'Money in against money out, month by month.',
    params: '{"from": "2026-01-01", "to": "2026-12-31"}',
  },
  {
    name: 'exchangeRate',
    purpose: 'What one currency is worth in another right now.',
    params: '{"text": "UAH"}',
  },
  {
    name: 'categorise',
    purpose:
      'Move every transaction matching a word into a category. Ask before doing it.',
    params: '{"text": "silpo", "category": "Groceries"}',
  },
  {
    name: 'setBudget',
    purpose: 'Set a monthly limit on a category. Ask before doing it.',
    params: '{"category": "Groceries", "amount": 400}',
  },
];

export interface ToolCall {
  tool: ToolName;
  text: string | null;
  account: string | null;
  category: string | null;
  amount: number | null;
  groupBy: Grouping;
  days: number | null;
  from: string | null;
  to: string | null;
}

export type Reply =
  | { kind: 'answer'; text: string }
  | { kind: 'call'; call: ToolCall }
  | { kind: 'unreadable'; text: string };

const isName = (value: unknown): value is ToolName =>
  typeof value === 'string' && (toolNames as readonly string[]).includes(value);

const asText = (value: unknown): string | null =>
  typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;

const asAnswer = (value: unknown): string | null =>
  typeof value === 'number' && Number.isFinite(value)
    ? String(value)
    : asText(value);

const asGrouping = (value: unknown): Grouping =>
  typeof value === 'string' && (groupings as readonly string[]).includes(value)
    ? (value as Grouping)
    : 'category';

const asCount = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) && value > 0
    ? Math.floor(value)
    : null;

const asDay = (value: unknown): string | null => {
  const text = asText(value);

  return text && /^\d{4}-\d{2}-\d{2}/.test(text) ? text.slice(0, 10) : null;
};

const jsonIn = (reply: string): unknown => {
  const start = reply.indexOf('{');
  const end = reply.lastIndexOf('}');

  if (start === -1 || end <= start) return null;

  try {
    return JSON.parse(reply.slice(start, end + 1));
  } catch {
    return null;
  }
};

/**
 * What the model said, read as either a call or a finished answer. A model
 * that wraps its JSON in prose or a fence is still understood; one that asks
 * for a tool nobody has is not, and says so rather than being obeyed.
 */
export const readReply = (reply: string): Reply => {
  const held = jsonIn(reply);

  if (typeof held !== 'object' || held === null) {
    return { kind: 'answer', text: reply.trim() };
  }

  const record = held as Record<string, unknown>;
  const answer = asAnswer(record.answer);

  if (answer) return { kind: 'answer', text: answer };

  const wanted = 'ask' in record ? record.ask : record.tool;
  if (wanted === undefined) return { kind: 'answer', text: reply.trim() };

  if (!isName(wanted)) {
    return {
      kind: 'unreadable',
      text: typeof wanted === 'string' ? wanted : JSON.stringify(wanted),
    };
  }

  return {
    kind: 'call',
    call: {
      tool: wanted,
      text: asText(record.text),
      account: asText(record.account),
      category: asText(record.category),
      amount:
        typeof record.amount === 'number' && Number.isFinite(record.amount)
          ? record.amount
          : null,
      groupBy: asGrouping(record.groupBy),
      days: asCount(record.days),
      from: asDay(record.from),
      to: asDay(record.to),
    },
  };
};

export const toolRules = (): string =>
  [
    'You may ask for data before answering. To ask, reply with only JSON:',
    '{"ask": "<name>", ...arguments}',
    'When you have enough, reply with only JSON: {"answer": "<your answer>"}',
    'Each reply is one or the other. Every figure you write came from a tool.',
    'Read each question on its own terms. Take the word you search for from',
    'the question in front of you. A question that points back — "and of',
    'those", "that purchase" — keeps the earlier word; a question that names',
    'nothing to search for wants a tool that needs no word.',
    '',
    'Names you may ask for:',
    ...TOOLS.map((tool) => `${tool.name} ${tool.params} — ${tool.purpose}`),
  ].join('\n');
