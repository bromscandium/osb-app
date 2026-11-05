import type { TranslationKey } from '@/lib/i18n/keys';
import { safeName } from '@/features/transactions/domain/items';

export interface NamedThing {
  id: string;
  name: string;
  kind?: string;
}

export interface EntryContext {
  today: string;
  baseCurrency: string;
  language: string;
  categories: readonly NamedThing[];
  accounts: readonly NamedThing[];
}

export interface EntryPart {
  amount: number;
  income: boolean;
  categoryId: string | null;
  accountId: string | null;
  note: string | null;
}

export interface EntryReply {
  type: 'expense' | 'income' | 'transfer';
  amount: number;
  currency: string;
  payee: string | null;
  note: string | null;
  occurredAt: string;
  categoryId: string | null;
  accountId: string | null;
  counterAccountId: string | null;
  rate: number | null;
  received: number | null;
  itemPrices?: readonly string[];
  parts: readonly EntryPart[];
}

const LIMIT = 60;

const listed = (things: readonly NamedThing[]): string =>
  things
    .slice(0, LIMIT)
    .map((thing) =>
      thing.kind
        ? `${thing.id}\t${thing.name}\t${thing.kind}`
        : `${thing.id}\t${thing.name}`,
    )
    .join('\n');

export const entrySystem = (context: EntryContext): string =>
  [
    'You turn one sentence about money into one transaction.',
    'Answer with a single JSON object and nothing else. No prose, no code fence.',
    'Keys: type, amount, currency, payee, note, occurredAt, categoryId,',
    'accountId, counterAccountId, rate, received, parts.',
    'type is "expense", "income" or "transfer". amount is a positive number.',
    'currency is a three-letter code.',
    `Use ${context.baseCurrency} when the sentence names no currency.`,
    'occurredAt is an ISO-8601 date-time in UTC.',
    `Today is ${context.today}.`,
    'type, amount, currency and occurredAt are always required.',
    'payee is what the money was spent on or the name it went to — the item',
    'itself: pizza, rent, salary. Put it there.',
    'note is only an extra detail the sentence adds beyond the item, or null.',
    'Always pick a categoryId and an accountId when anything at all fits;',
    'null is for when the lists truly hold nothing close.',
    'A sentence about moving money between two of these accounts is a transfer:',
    'accountId is the one it left, counterAccountId is the one it reached,',
    'and categoryId is null. Every other sentence leaves counterAccountId null.',
    'categoryId, accountId and counterAccountId must be an id from the lists below, or null.',
    'rate is how much of the account currency one unit of the amount costs,',
    'named only when the sentence gives one, otherwise null.',
    'received is what landed on the other account of a transfer in its own',
    'currency, named only when the sentence gives it, otherwise null.',
    'parts is for one payment split across several categories or accounts.',
    'Each part holds amount, income, categoryId, accountId, note. The parts',
    'add up to amount. Leave parts empty for an ordinary transaction.',
    'Every id you write is one from the lists below.',
    'The third column of an account is its kind: cash, bank, card and so on.',
    'A sentence naming a kind — paid cash, on the card, from the bank —',
    'picks the account of that kind. If several match, pick the one whose',
    'currency the amount is in. Only use null when nothing matches at all.',
    '',
    'Categories (id, name):',
    listed(context.categories),
    '',
    'Accounts (id, name, kind):',
    listed(context.accounts),
  ].join('\n');

export const stripFence = (text: string): string => {
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(text);
  const body = (fenced?.[1] ?? text).trim();

  const opens = body.indexOf('{');
  const closes = body.lastIndexOf('}');

  return opens !== -1 && closes > opens ? body.slice(opens, closes + 1) : body;
};

const named = (value: string | null): string | null =>
  value === null ? null : safeName(value) || null;

const asText = (value: unknown): string | null =>
  typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;

const known = (
  value: unknown,
  things: readonly NamedThing[],
): string | null => {
  const id = asText(value);

  return id !== null && things.some((thing) => thing.id === id) ? id : null;
};

const positive = (value: unknown): number | null => {
  const held = Number(value);

  return Number.isFinite(held) && held > 0 ? held : null;
};

const readParts = (value: unknown, context: EntryContext): EntryPart[] => {
  if (!Array.isArray(value)) return [];

  return value.flatMap((held) => {
    if (typeof held !== 'object' || held === null) return [];

    const part = held as Record<string, unknown>;
    const amount = positive(part.amount);

    if (amount === null) return [];

    return [
      {
        amount,
        income: part.income === true,
        categoryId: known(part.categoryId, context.categories),
        accountId: known(part.accountId, context.accounts),
        note: asText(part.note),
      },
    ];
  });
};

const entryType = (
  value: unknown,
  counterAccountId: string | null,
): EntryReply['type'] => {
  if (counterAccountId !== null) return 'transfer';

  return value === 'income' ? 'income' : 'expense';
};

const readObject = (text: string): Record<string, unknown> | null => {
  let held: unknown;

  try {
    held = JSON.parse(stripFence(text));
  } catch {
    return null;
  }

  if (typeof held !== 'object' || held === null || Array.isArray(held)) {
    return null;
  }

  return held as Record<string, unknown>;
};

const readCurrency = (value: unknown, base: string): string => {
  const currency = asText(value)?.toUpperCase() ?? base;

  return /^[A-Z]{3}$/.test(currency) ? currency : base;
};

const readOccurredAt = (value: unknown, today: string): string => {
  const when = asText(value);
  const parsed = when === null ? NaN : Date.parse(when);

  return Number.isFinite(parsed) ? new Date(parsed).toISOString() : today;
};

export const readEntryReply = (
  text: string,
  context: EntryContext,
): EntryReply | null => {
  const row = readObject(text);

  if (row === null) return null;

  const counterAccountId = known(row.counterAccountId, context.accounts);
  const amount = Number(row.amount);

  if (!Number.isFinite(amount) || amount < 0) return null;

  return {
    type: entryType(row.type, counterAccountId),
    amount,
    currency: readCurrency(row.currency, context.baseCurrency),
    payee: named(asText(row.payee) ?? asText(row.note)),
    note: asText(row.payee) === null ? null : asText(row.note),
    occurredAt: readOccurredAt(row.occurredAt, context.today),
    categoryId:
      counterAccountId === null
        ? known(row.categoryId, context.categories)
        : null,
    accountId: known(row.accountId, context.accounts),
    counterAccountId,
    rate: positive(row.rate),
    received: positive(row.received),
    parts: readParts(row.parts, context),
  };
};

export const missingIn = (draft: EntryReply): TranslationKey[] => {
  const parts = draft.parts ?? [];
  const partsHoldAccounts =
    parts.length > 0 && parts.every((part) => part.accountId !== null);
  const transfer = draft.type === 'transfer';
  const checks: readonly (readonly [boolean, TranslationKey])[] = [
    [!draft.accountId && !partsHoldAccounts, 'transactions.account'],
    [transfer && !draft.counterAccountId, 'transactions.counterAccount'],
    [
      !transfer && parts.length === 0 && !draft.categoryId,
      'transactions.category',
    ],
  ];

  return checks.filter(([gap]) => gap).map(([, key]) => key);
};

export const partsLeft = (
  total: number,
  parts: readonly EntryPart[],
): number => {
  const taken = parts.reduce(
    (held, part) => held + (part.income ? 1 : -1) * part.amount,
    0,
  );

  return Math.round((-total - taken) * 1_000_000);
};
