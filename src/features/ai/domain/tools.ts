import type { ToolParameters } from '@/lib/ai/types';

import { LOOK_ACCENTS, LOOK_THEMES } from './propose-look';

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
  'listDrafts',
  'postDrafts',
  'newRecurring',
  'editRecurring',
  'editAccount',
  'editCategory',
  'editTag',
  'addTransfer',
  'splitItems',
  'addNote',
  'editTransaction',
  'setAppearance',
  'walletFlow',
] as const;

export const groupings = ['category', 'account', 'payee', 'tag'] as const;
export type Grouping = (typeof groupings)[number];

export type ToolName = (typeof toolNames)[number];

export interface ToolSpec {
  name: ToolName;
  purpose: string;
  params: string;
  parameters: ToolParameters;
}

const DAY = {
  type: 'string',
  description: 'A day as YYYY-MM-DD.',
} as const;

const ACCOUNT = {
  type: 'string',
  description: 'An account name, to look at that account alone.',
} as const;

const PERIOD = { from: DAY, to: DAY } as const;

const SCHEDULE = {
  name: { type: 'string', description: 'What the payment is called.' },
  amount: { type: 'number', description: 'The amount, always positive.' },
  type: { type: 'string', enum: ['expense', 'income'] },
  frequency: {
    type: 'string',
    enum: ['daily', 'weekly', 'monthly', 'yearly'],
  },
  startsOn: DAY,
  account: ACCOUNT,
  category: { type: 'string', description: 'A category name.' },
} as const;

const shape = (
  properties: ToolParameters['properties'],
  required: readonly string[] = [],
): ToolParameters => ({
  type: 'object',
  properties,
  ...(required.length > 0 ? { required } : {}),
});

export const TOOLS: readonly ToolSpec[] = [
  {
    name: 'searchTransactions',
    purpose:
      'Find transactions whose payee, note or category contains a word, or every transaction in the period when no word is given. Returns how many, each one and their total.',
    params:
      '{"text": "pizza", "from": "2026-01-01", "to": "2026-12-31", "account": "Monobank"}',
    parameters: shape(
      {
        text: {
          type: 'string',
          description: 'A word from a payee, note or category.',
        },
        ...PERIOD,
        account: ACCOUNT,
      },
      ['from', 'to'],
    ),
  },
  {
    name: 'largestTransactions',
    purpose:
      'The biggest single purchases, largest first. Takes no word to match, so use it whenever the question is about the largest, dearest or biggest spending itself.',
    params: '{"from": "2026-01-01", "to": "2026-12-31", "account": "Cash"}',
    parameters: shape({ ...PERIOD, account: ACCOUNT }, ['from', 'to']),
  },
  {
    name: 'spendingBy',
    purpose:
      'Total spending grouped by category, account, payee or tag, largest first.',
    params:
      '{"groupBy": "payee", "from": "2026-08-01", "to": "2026-08-31", "account": "Cash"}',
    parameters: shape(
      {
        groupBy: { type: 'string', enum: [...groupings] },
        ...PERIOD,
        account: ACCOUNT,
      },
      ['groupBy', 'from', 'to'],
    ),
  },
  {
    name: 'accountBalances',
    purpose: 'What every account holds right now, in its own currency.',
    params: '{}',
    parameters: shape({}),
  },
  {
    name: 'budgetStatus',
    purpose:
      'Every budget: its limit, what is spent against it and what is left.',
    params: '{}',
    parameters: shape({}),
  },
  {
    name: 'comparePeriods',
    purpose:
      'Spending over a period against the period of the same length before it.',
    params: '{"from": "2026-08-01", "to": "2026-08-31"}',
    parameters: shape(PERIOD, ['from', 'to']),
  },
  {
    name: 'upcoming',
    purpose: 'Recurring payments due within so many days.',
    params: '{"days": 7}',
    parameters: shape(
      { days: { type: 'integer', description: 'How many days ahead.' } },
      ['days'],
    ),
  },
  {
    name: 'netWorth',
    purpose: 'What everything was worth at the end of each month.',
    params: '{"from": "2026-01-01", "to": "2026-12-31"}',
    parameters: shape(PERIOD, ['from', 'to']),
  },
  {
    name: 'cashFlow',
    purpose: 'Money in against money out, month by month.',
    params: '{"from": "2026-01-01", "to": "2026-12-31"}',
    parameters: shape(PERIOD, ['from', 'to']),
  },
  {
    name: 'exchangeRate',
    purpose: 'What one currency is worth in another right now.',
    params: '{"text": "UAH"}',
    parameters: shape(
      { text: { type: 'string', description: 'A currency code such as UAH.' } },
      ['text'],
    ),
  },
  {
    name: 'categorise',
    purpose:
      'Move every transaction matching a word into a category. The person confirms it on a card.',
    params: '{"text": "silpo", "category": "Groceries"}',
    parameters: shape(
      {
        text: {
          type: 'string',
          description: 'The word the transactions share.',
        },
        category: {
          type: 'string',
          description: 'The category name to move them into.',
        },
      },
      ['text', 'category'],
    ),
  },
  {
    name: 'setBudget',
    purpose:
      'Set or change the limit on a category: its amount, period, the account it watches, the days it runs between and whether what is left carries over. Pass only what the person names. The person confirms it on a card.',
    params:
      '{"category": "Cafes", "amount": 3000, "period": "weekly", "rollover": true, "account": "Monobank"}',
    parameters: shape(
      {
        category: { type: 'string' },
        amount: {
          type: 'number',
          description: 'The limit in the base currency.',
        },
        period: {
          type: 'string',
          enum: ['weekly', 'monthly', 'quarterly', 'yearly'],
        },
        rollover: {
          type: 'boolean',
          description: 'Whether what is left carries into the next period.',
        },
        account: ACCOUNT,
        startsOn: DAY,
        endsOn: DAY,
      },
      ['category'],
    ),
  },
  {
    name: 'listDrafts',
    purpose:
      'Transactions still waiting as drafts, with their account, newest first.',
    params: '{}',
    parameters: shape({}),
  },
  {
    name: 'postDrafts',
    purpose:
      'Turn drafts into real transactions: those matching a word, or all of them when no word is given. The person confirms it on a card.',
    params: '{"text": "silpo"}',
    parameters: shape({
      text: {
        type: 'string',
        description: 'A word from the drafts to post, or nothing for all.',
      },
    }),
  },
  {
    name: 'newRecurring',
    purpose:
      'Create a recurring payment. Call it only when the person says in their own words that it is a new recurring payment (for example "нова регулярка"); a plain "add" is a single transaction. The person confirms it on a card.',
    params:
      '{"name": "Netflix", "amount": 349, "type": "expense", "frequency": "monthly", "startsOn": "2026-12-13", "account": "Monobank", "category": "Subscriptions"}',
    parameters: shape(SCHEDULE, ['name', 'amount', 'frequency']),
  },
  {
    name: 'editRecurring',
    purpose:
      'Change a recurring payment found by its name. Call it only when the person says they are changing a recurring payment (for example "зміни регулярку"). Pass only what changes. The person confirms it on a card.',
    params: '{"name": "Spotify", "amount": 229}',
    parameters: shape(SCHEDULE, ['name']),
  },
  {
    name: 'editAccount',
    purpose: 'Rename an account. The person confirms it on a card.',
    params: '{"name": "Кеш", "newName": "Готівка"}',
    parameters: shape({ name: ACCOUNT, newName: { type: 'string' } }, [
      'name',
      'newName',
    ]),
  },
  {
    name: 'editCategory',
    purpose:
      'Create a category, or rename one that exists. The person confirms it on a card.',
    params: '{"name": "Pets", "kind": "expense"}',
    parameters: shape(
      {
        name: { type: 'string' },
        newName: { type: 'string' },
        kind: { type: 'string', enum: ['expense', 'income'] },
      },
      ['name'],
    ),
  },
  {
    name: 'editTag',
    purpose:
      'Create a tag or rename one, and optionally put it on every transaction matching a word. The person confirms it on a card.',
    params: '{"name": "Vacation", "text": "booking"}',
    parameters: shape(
      {
        name: { type: 'string' },
        newName: { type: 'string' },
        text: {
          type: 'string',
          description: 'A word from the transactions to tag.',
        },
      },
      ['name'],
    ),
  },
  {
    name: 'addTransfer',
    purpose:
      'Move money between two accounts of the person. amount is what left the first account, in its currency. For accounts in different currencies give either received (what arrived) or rate (how much of the second currency one unit of the first bought). The person confirms it on a card.',
    params:
      '{"from": "Monobank", "to": "Cash USD", "amount": 8300, "rate": 0.0241, "fee": 50}',
    parameters: shape(
      {
        from: ACCOUNT,
        to: ACCOUNT,
        amount: { type: 'number' },
        received: { type: 'number' },
        rate: { type: 'number' },
        fee: { type: 'number' },
        feeCurrency: { type: 'string' },
      },
      ['from', 'to', 'amount'],
    ),
  },
  {
    name: 'splitItems',
    purpose:
      'Split the newest transaction matching a word into parts by category. The parts must add up to its amount. The person confirms it on a card.',
    params:
      '{"text": "silpo", "parts": [{"category": "Food", "amount": 400}, {"category": "Home", "amount": 212}]}',
    parameters: shape(
      {
        text: { type: 'string', description: 'A word from the transaction.' },
        parts: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              category: { type: 'string' },
              amount: { type: 'number' },
            },
            required: ['category', 'amount'],
          },
        },
      },
      ['text', 'parts'],
    ),
  },
  {
    name: 'addNote',
    purpose:
      'Write a note on the newest transaction matching a word. The person confirms it on a card.',
    params: '{"text": "rozetka", "note": "a present for mum"}',
    parameters: shape(
      {
        text: { type: 'string', description: 'A word from the transaction.' },
        note: { type: 'string' },
      },
      ['text', 'note'],
    ),
  },
  {
    name: 'editTransaction',
    purpose:
      'Change the amount, account, category or day of the newest transaction matching a word. Pass only what changes. The person confirms it on a card.',
    params: '{"text": "atb", "amount": 260, "account": "Cash"}',
    parameters: shape(
      {
        text: { type: 'string', description: 'A word from the transaction.' },
        amount: { type: 'number' },
        account: ACCOUNT,
        category: { type: 'string' },
        date: DAY,
      },
      ['text'],
    ),
  },
  {
    name: 'setAppearance',
    purpose:
      'Change how the app looks: the theme, the accent colour, the saturation or the surface. Pass only what changes. The person confirms it on a card.',
    params: '{"theme": "dark", "accent": "violet"}',
    parameters: shape({
      theme: { type: 'string', enum: [...LOOK_THEMES] },
      accent: { type: 'string', enum: [...LOOK_ACCENTS] },
      saturation: { type: 'string', enum: ['vivid', 'normal', 'muted'] },
      surface: { type: 'string', enum: ['tinted', 'monochrome'] },
    }),
  },
  {
    name: 'walletFlow',
    purpose:
      'What one account held at the start and end of a period, what came in, what went out and what was moved by transfers.',
    params: '{"account": "Cash", "from": "2026-10-01", "to": "2026-10-31"}',
    parameters: shape({ account: ACCOUNT, ...PERIOD }, ['account']),
  },
];

const CHANGES: readonly ToolName[] = [
  'categorise',
  'setBudget',
  'postDrafts',
  'newRecurring',
  'editRecurring',
  'editAccount',
  'editCategory',
  'editTag',
  'addTransfer',
  'splitItems',
  'addNote',
  'editTransaction',
  'setAppearance',
];

export const toolsFor = (onlyReading: boolean): readonly ToolSpec[] =>
  onlyReading ? TOOLS.filter((tool) => !CHANGES.includes(tool.name)) : TOOLS;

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
  args: Readonly<Record<string, unknown>>;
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
      args: record,
    },
  };
};

export const toolRules = (onlyReading = false): string =>
  [
    'To call a tool, reply with only this JSON: {"ask": "<name>", ...arguments}.',
    'When you have the figures, reply with only this JSON: {"answer": "<your answer>"}.',
    'Each reply holds exactly one of the two.',
    'Take the search word from the question in front of you. When the question points back to an earlier one ("and of those", "that purchase"), keep the earlier word.',
    '',
    'Tools:',
    ...toolsFor(onlyReading).map(
      (tool) => `${tool.name} ${tool.params}: ${tool.purpose}`,
    ),
  ].join('\n');
