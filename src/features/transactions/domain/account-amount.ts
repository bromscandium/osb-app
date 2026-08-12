import { microsFromRaw, type Micros } from '@/lib/money';

export interface AccountAmountInput {
  amount: number;
  currency: string;
  accountCurrency: string;
  rate: number;
}

/**
 * What the account itself gained or lost, in the money that account holds. A
 * rate belongs to the moment the row was written and is spent here once; a
 * balance that keeps reaching for today's rate reports a hryvnia account
 * growing on a day nothing was spent.
 */
export const inAccountCurrency = (input: AccountAmountInput): Micros => {
  if (input.currency.toUpperCase() === input.accountCurrency.toUpperCase()) {
    return microsFromRaw(Math.round(input.amount));
  }

  const rate = Number.isFinite(input.rate) && input.rate !== 0 ? input.rate : 1;

  return microsFromRaw(Math.round(input.amount * rate));
};
