import { microsFromRaw, type Micros } from '@/lib/money';

export interface AccountAmountInput {
  amount: number;
  currency: string;
  accountCurrency: string;
  rate: number;
}

export const inAccountCurrency = (input: AccountAmountInput): Micros => {
  if (input.currency.toUpperCase() === input.accountCurrency.toUpperCase()) {
    return microsFromRaw(Math.round(input.amount));
  }

  const rate = Number.isFinite(input.rate) && input.rate !== 0 ? input.rate : 1;

  return microsFromRaw(Math.round(input.amount * rate));
};
