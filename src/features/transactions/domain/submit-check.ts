import { parseAmountInput, type Micros } from '@/lib/money';
import type { TranslationKey } from '@/lib/i18n/keys';

import {
  draftSchema,
  parsedRate,
  requiresCategory,
  toTransactionValues,
  type TransactionDraft,
} from './draft';
import type { FormState } from './form-state';
import { pricesAsMicros } from './item-prices';
import { tidyItems } from './items';
import { isBalanced, usableParts, type SplitPart } from './split';

export interface SubmitFailure {
  ok: false;
  field: string;
  key: TranslationKey;
}

export interface SubmitReady {
  ok: true;
  values: ReturnType<typeof toTransactionValues> & {
    itemPrices: ReturnType<typeof pricesAsMicros>;
  };
  itemsLine: string | null;
  chosen: SplitPart[];
}

export interface SubmitInput {
  form: FormState;
  splitting: boolean;
  parts: readonly SplitPart[];
  signedAmount: Micros;
  accountCurrency: string | null;
}

const ISSUE_KEYS = {
  transferNeedsCounterAccount:
    'transactions.errors.transferNeedsCounterAccount',
  transferNeedsTwoAccounts: 'transactions.errors.transferNeedsTwoAccounts',
} as const;

const fail = (field: string, key: TranslationKey): SubmitFailure => ({
  ok: false,
  field,
  key,
});

const heldAccount = (input: SubmitInput): string | null =>
  input.splitting
    ? (usableParts(input.parts).find((part) => part.accountId)?.accountId ??
      null)
    : input.form.accountId;

const fieldFailure = (
  input: SubmitInput,
  amount: number | null,
  held: string | null,
): SubmitFailure | null => {
  const { form } = input;

  if (amount === null || amount < 0)
    return fail('amount', 'transactions.errors.amount');
  if (!held) return fail('accountId', 'transactions.errors.account');
  if (!form.itemsLine.trim())
    return fail('itemsLine', 'transactions.errors.item');
  if (!input.splitting && requiresCategory(form.type) && !form.categoryId)
    return fail('categoryId', 'transactions.errors.category');

  return null;
};

const draftOf = (
  form: FormState,
  amount: number,
  held: string,
  accountCurrency: string | null,
): TransactionDraft => ({
  type: form.type,
  amount,
  currency: form.currency,
  occurredAt: form.occurredAt,
  accountId: held,
  counterAccountId: form.counterAccountId,
  categoryId: form.categoryId,
  itemsLine: tidyItems(form.itemsLine) || null,
  note: form.note || null,
  counted: form.counted,
  negative: form.negative,
  rate: parsedRate(form.rate),
  baseRate: parsedRate(form.baseRate),
  received: parsedRate(form.received),
  fee: parseAmountInput(form.fee),
  feeCurrency: form.feeCurrency || accountCurrency || form.currency,
});

const issueFailure = (
  issue:
    | {
        message: string;
        path: readonly PropertyKey[];
      }
    | undefined,
): SubmitFailure =>
  fail(
    String(issue?.path[0] ?? 'amount'),
    ISSUE_KEYS[issue?.message as keyof typeof ISSUE_KEYS] ??
      'transactions.errors.amount',
  );

const splitFailure = (
  input: SubmitInput,
  chosen: readonly SplitPart[],
): SubmitFailure | null => {
  if (!input.splitting) return null;
  if (chosen.length === 0 || !isBalanced(input.signedAmount, chosen))
    return fail('amount', 'transactions.errors.split');
  if (chosen.some((part) => !part.accountId))
    return fail('accountId', 'transactions.errors.account');

  return null;
};

export const checkSubmission = (
  input: SubmitInput,
): SubmitFailure | SubmitReady => {
  const { form } = input;
  const amount = parseAmountInput(form.amount);
  const held = heldAccount(input);
  const failure = fieldFailure(input, amount, held);

  if (failure) return failure;

  const parsed = draftSchema.safeParse(
    draftOf(form, amount ?? 0, held ?? '', input.accountCurrency),
  );

  if (!parsed.success) return issueFailure(parsed.error.issues[0]);

  const chosen = usableParts(input.parts);

  return (
    splitFailure(input, chosen) ?? {
      ok: true,
      values: {
        ...toTransactionValues(parsed.data),
        itemPrices: pricesAsMicros(form.itemPrices),
      },
      itemsLine: tidyItems(form.itemsLine) || null,
      chosen,
    }
  );
};
