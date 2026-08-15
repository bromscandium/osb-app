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

export interface EntryReply {
  type: 'expense' | 'income';
  amount: number;
  currency: string;
  payee: string | null;
  note: string | null;
  occurredAt: string;
  categoryId: string | null;
  accountId: string | null;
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
    'Keys: type, amount, currency, payee, note, occurredAt, categoryId, accountId.',
    'type is "expense" or "income". amount is a positive number, never signed.',
    'currency is a three-letter code.',
    `Use ${context.baseCurrency} when the sentence names no currency.`,
    'occurredAt is an ISO-8601 date-time in UTC.',
    `Today is ${context.today}.`,
    'type, amount, currency and occurredAt are always required.',
    'categoryId and accountId must be an id from the lists below, or null.',
    'Never invent an id.',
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

const asText = (value: unknown): string | null =>
  typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;

const known = (
  value: unknown,
  things: readonly NamedThing[],
): string | null => {
  const id = asText(value);

  return id !== null && things.some((thing) => thing.id === id) ? id : null;
};

export const readEntryReply = (
  text: string,
  context: EntryContext,
): EntryReply | null => {
  let held: unknown;

  try {
    held = JSON.parse(stripFence(text));
  } catch {
    return null;
  }

  if (typeof held !== 'object' || held === null || Array.isArray(held)) {
    return null;
  }

  const row = held as Record<string, unknown>;
  const amount = Number(row.amount);

  if (!Number.isFinite(amount) || amount <= 0) return null;

  const currency = asText(row.currency)?.toUpperCase() ?? context.baseCurrency;
  const when = asText(row.occurredAt);
  const parsed = when === null ? NaN : Date.parse(when);

  return {
    type: row.type === 'income' ? 'income' : 'expense',
    amount,
    currency: /^[A-Z]{3}$/.test(currency) ? currency : context.baseCurrency,
    payee: asText(row.payee),
    note: asText(row.note),
    occurredAt: Number.isFinite(parsed)
      ? new Date(parsed).toISOString()
      : context.today,
    categoryId: known(row.categoryId, context.categories),
    accountId: known(row.accountId, context.accounts),
  };
};
