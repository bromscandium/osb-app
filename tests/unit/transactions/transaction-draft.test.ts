import { describe, expect, it } from 'bun:test';

import {
  draftSchema,
  requiresCategory,
  requiresCounterAccount,
  defaultNegative,
  signedAmount,
  toTransactionValues,
  type TransactionDraft,
  parsedRate,
} from '@/features/transactions/domain/draft';
import { fromMicros, toMicros } from '@/lib/money';

const draft = (
  overrides: Partial<TransactionDraft> = {},
): TransactionDraft => ({
  type: 'expense',
  amount: 25,
  currency: 'UAH',
  occurredAt: '2026-08-03T09:12:44.000Z',
  accountId: 'account-1',
  counterAccountId: null,
  rate: null,
  baseRate: null,
  received: null,
  fee: null,
  feeCurrency: null,
  categoryId: 'category-1',
  itemsLine: null,
  note: null,
  counted: true,
  negative: true,
  ...overrides,
});

describe('signedAmount', () => {
  it('makes an expense negative', () => {
    expect(fromMicros(signedAmount('expense', 25))).toBe(-25);
  });

  it('makes income positive', () => {
    expect(fromMicros(signedAmount('income', 25))).toBe(25);
  });

  it('makes a transfer negative, since it is stored on the source', () => {
    expect(fromMicros(signedAmount('transfer', 25))).toBe(-25);
  });

  it('ignores a sign the user typed, because the type decides direction', () => {
    expect(signedAmount('expense', -25)).toBe(signedAmount('expense', 25));
    expect(signedAmount('income', -25)).toBe(signedAmount('income', 25));
  });
});

describe('draftSchema', () => {
  it('accepts a valid expense', () => {
    expect(draftSchema.safeParse(draft()).success).toBe(true);
  });

  it('takes a zero and refuses a negative amount', () => {
    expect(draftSchema.safeParse(draft({ amount: 0 })).success).toBe(true);
    expect(draftSchema.safeParse(draft({ amount: -5 })).success).toBe(false);
  });

  it('rejects a transfer with no destination', () => {
    const result = draftSchema.safeParse(
      draft({ type: 'transfer', counterAccountId: null }),
    );

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe(
        'transferNeedsCounterAccount',
      );
    }
  });

  it('rejects a transfer to the same account', () => {
    const result = draftSchema.safeParse(
      draft({
        type: 'transfer',
        accountId: 'account-1',
        counterAccountId: 'account-1',
      }),
    );

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe('transferNeedsTwoAccounts');
    }
  });

  it('rejects a timestamp that is not ISO', () => {
    expect(
      draftSchema.safeParse(draft({ occurredAt: '2026-08-03 09:12:44' }))
        .success,
    ).toBe(false);
  });
});

describe('toTransactionValues', () => {
  it('converts the amount to signed micro-units', () => {
    expect(toTransactionValues(draft()).amount).toBe(toMicros(-25));
  });

  it('drops the category on a transfer, which has no category', () => {
    const values = toTransactionValues(
      draft({
        type: 'transfer',
        counterAccountId: 'account-2',
        categoryId: 'category-1',
      }),
    );

    expect(values.categoryId).toBeNull();
    expect(values.counterAccountId).toBe('account-2');
  });

  it('drops the counter account on anything that is not a transfer', () => {
    const values = toTransactionValues(
      draft({ type: 'income', counterAccountId: 'account-2' }),
    );

    expect(values.counterAccountId).toBeNull();
  });

  it('trims a note and treats whitespace as empty', () => {
    expect(toTransactionValues(draft({ note: '  lunch  ' })).note).toBe(
      'lunch',
    );
    expect(toTransactionValues(draft({ note: '   ' })).note).toBeNull();
  });
});

describe('field requirements', () => {
  it('asks for a category only on expense and income', () => {
    expect(requiresCategory('expense')).toBe(true);
    expect(requiresCategory('income')).toBe(true);
    expect(requiresCategory('transfer')).toBe(false);
    expect(requiresCategory('opening')).toBe(false);
  });

  it('asks for a counter account only on a transfer', () => {
    expect(requiresCounterAccount('transfer')).toBe(true);
    expect(requiresCounterAccount('expense')).toBe(false);
  });
});

describe('parsedRate', () => {
  it('reads a rate someone typed', () => {
    expect(parsedRate('48.5')).toBe(48.5);
  });

  it('accepts the comma a European keyboard gives', () => {
    expect(parsedRate('48,5')).toBe(48.5);
  });

  it('treats an empty box as no opinion, not as one to one', () => {
    expect(parsedRate('')).toBeNull();
    expect(parsedRate('   ')).toBeNull();
  });

  it('refuses a rate that would erase the amount', () => {
    for (const input of ['0', '-3', 'abc']) {
      expect(parsedRate(input)).toBeNull();
    }
  });
});

describe('what a transaction cannot be saved without', () => {
  it('needs a category when the type has one', () => {
    expect(requiresCategory('expense')).toBe(true);
    expect(requiresCategory('income')).toBe(true);
  });

  it('asks for none where there is no field to fill', () => {
    expect(requiresCategory('transfer')).toBe(false);
    expect(requiresCategory('correction')).toBe(false);
    expect(requiresCategory('opening')).toBe(false);
  });
});

describe('a sign the writer chose rather than the type', () => {
  it('starts where the type would put it', () => {
    expect(defaultNegative('expense')).toBe(true);
    expect(defaultNegative('transfer')).toBe(true);
    expect(defaultNegative('income')).toBe(false);
  });

  it('wins over the type once it is set', () => {
    expect(fromMicros(signedAmount('expense', 100, false))).toBe(100);
    expect(fromMicros(signedAmount('income', 100, true))).toBe(-100);
  });

  it('reads the magnitude, whichever way it was typed', () => {
    expect(signedAmount('expense', -25, true)).toBe(
      signedAmount('expense', 25, true),
    );
  });
});
