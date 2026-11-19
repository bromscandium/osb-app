import {
  accountBalance,
  type BalanceInput,
} from '@/features/accounts/domain/balance';
import { signedAmount } from '@/features/transactions/domain/draft';
import type { Micros } from '@/lib/money';
import type { TransactionType } from '@/lib/db/schema/transactions';
import { draftSummary, type ChatMessage } from './chat';
import type { EntryPart, EntryReply, NamedThing } from './entry';
import { fromMicros, microsFromRaw } from '@/lib/money';
import type { BalanceRow, DueRow, ScheduleRow } from './tool-answers';

export interface PanelCategory {
  id: string;
  name: string;
  kind: string;
  icon: string | null;
  color: string | null;
}

export interface PanelAccount extends BalanceInput {
  id: string;
  name: string;
  currency: string;
  archived: boolean;
  typeName: string | null;
}

export interface PanelRecurrence {
  id: string;
  template: unknown;
  frequency: string;
  nextRunAt: string | null;
}

export interface PanelTagLink {
  transactionId: string;
  name: string;
}

export interface CategoryFace {
  categoryName: string | null;
  categoryIcon: string | null;
  categoryColor: string | null;
}

export interface DraftFace extends CategoryFace {
  type: TransactionType;
  title: string;
  accountName: string | null;
  amount: Micros;
  currency: string;
  note: string | null;
  counterAccountName: string | null;
}

const looksLikeJson = (text: string): boolean =>
  text.trim().startsWith('{') || text.trim().startsWith('```');

export const replyText = (
  draft: EntryReply | null,
  spoken: string,
  fallback: string,
): string => {
  if (draft) return draftSummary(draft);

  return looksLikeJson(spoken) ? fallback : spoken.trim();
};

export const historyOf = (
  messages: readonly ChatMessage[],
): { from: 'you' | 'assistant'; text: string }[] =>
  messages
    .filter((message) => message.from !== 'permission')
    .map((message) => ({
      from: message.from === 'you' ? ('you' as const) : ('assistant' as const),
      text: message.text,
    }));

export const namedCategories = (
  categories: readonly PanelCategory[],
): NamedThing[] =>
  categories
    .filter((row) => row.kind === 'expense' || row.kind === 'income')
    .map((row) => ({ id: row.id, name: row.name }));

export const namedAccounts = (
  accounts: readonly PanelAccount[],
): NamedThing[] =>
  accounts
    .filter((row) => !row.archived)
    .map((row) => ({
      id: row.id,
      name: `${row.name} (${row.currency})`,
      kind: row.typeName ?? undefined,
    }));

export const balancesOf = (accounts: readonly PanelAccount[]): BalanceRow[] =>
  accounts
    .filter((account) => !account.archived)
    .map((account) => ({
      id: account.id,
      name: account.name,
      currency: account.currency,
      balance: Number(
        accountBalance({
          openingBalance: account.openingBalance,
          movement: account.movement,
          counterMovement: account.counterMovement,
        }),
      ),
    }));

const dueOf = (entry: PanelRecurrence, baseCurrency: string): DueRow => {
  const template = entry.template as {
    note?: string;
    amount?: number;
    currency?: string;
  };

  return {
    name: template.note ?? entry.frequency,
    when: entry.nextRunAt ?? '',
    amount: Number(template.amount ?? 0),
    currency: template.currency ?? baseCurrency,
  };
};

export const dueRowsOf = (
  recurring: readonly PanelRecurrence[],
  baseCurrency: string,
): DueRow[] =>
  recurring
    .filter((entry) => entry.nextRunAt)
    .map((entry) => dueOf(entry, baseCurrency));

interface HeldTemplate {
  type?: string;
  note?: string | null;
  itemsLine?: string | null;
  amount?: number;
  currency?: string;
  accountId?: string;
  categoryId?: string | null;
}

export const schedulesOf = (
  recurring: readonly PanelRecurrence[],
  names: {
    accounts: readonly { id: string; name: string }[];
    categories: readonly { id: string; name: string }[];
    baseCurrency: string;
  },
): ScheduleRow[] =>
  recurring.map((entry) => {
    const template = entry.template as HeldTemplate;

    return {
      id: entry.id,
      name: template.note ?? template.itemsLine ?? entry.frequency,
      amount: Math.abs(fromMicros(microsFromRaw(Number(template.amount ?? 0)))),
      type: template.type === 'income' ? 'income' : 'expense',
      currency: template.currency ?? names.baseCurrency,
      frequency: entry.frequency,
      accountName: nameIn(names.accounts, template.accountId ?? null),
      categoryName: nameIn(names.categories, template.categoryId ?? null),
    };
  });

export const tagsOf = (
  links: readonly PanelTagLink[],
): Record<string, string[]> =>
  links.reduce<Record<string, string[]>>((held, link) => {
    held[link.transactionId] = [...(held[link.transactionId] ?? []), link.name];

    return held;
  }, {});

const nameIn = (
  things: readonly { id: string; name: string }[],
  id: string | null,
): string | null => things.find((row) => row.id === id)?.name ?? null;

export const categoryFaceOf = (
  category: PanelCategory | undefined,
): CategoryFace => ({
  categoryName: category?.name ?? null,
  categoryIcon: category?.icon ?? null,
  categoryColor: category?.color ?? null,
});

export const draftFaceOf = (
  draft: EntryReply,
  categories: readonly PanelCategory[],
  accounts: readonly PanelAccount[],
  fallback: string,
): DraftFace => {
  const category = categories.find((row) => row.id === draft.categoryId);

  return {
    type: draft.type,
    title: draft.payee ?? draft.note ?? category?.name ?? fallback,
    ...categoryFaceOf(category),
    accountName: nameIn(accounts, draft.accountId),
    amount: signedAmount(draft.type, draft.amount),
    currency: draft.currency,
    note: draft.note,
    counterAccountName: nameIn(accounts, draft.counterAccountId),
  };
};

interface PartLookup {
  categories: readonly PanelCategory[];
  accounts: readonly PanelAccount[];
  rateTo: (from: string, to: string) => number;
}

export const partFaceOf = (
  part: EntryPart,
  currency: string,
  { categories, accounts, rateTo }: PartLookup,
) => {
  const category = categories.find((row) => row.id === part.categoryId);
  const account = accounts.find((row) => row.id === part.accountId);

  return {
    accountCurrency: account?.currency ?? null,
    rate: account ? rateTo(currency, account.currency) : 1,
    ...categoryFaceOf(category),
    accountName: account?.name ?? null,
  };
};

const payeeAndNote = (draft: EntryReply) => ({
  payee: draft.payee ?? draft.note ?? '',
  note: draft.payee ? (draft.note ?? '') : '',
});

export const editParamsOf = (draft: EntryReply): Record<string, string> => ({
  type: draft.type,
  amount: String(draft.amount),
  currency: draft.currency,
  ...payeeAndNote(draft),
  occurredAt: draft.occurredAt,
  accountId: draft.accountId ?? '',
  counterAccountId: draft.counterAccountId ?? '',
  categoryId: draft.categoryId ?? '',
  rate: String(draft.rate ?? ''),
  received: String(draft.received ?? ''),
  parts: JSON.stringify(draft.parts ?? []),
});
