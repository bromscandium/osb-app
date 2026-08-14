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

export interface FrozenMoneyInput {
  amount: number;
  currency: string;
  baseCurrency: string;
  accountCurrency: string;
  counterCurrency: string | null;
  received?: number | null;
  rateTo: (currency: string) => number;
}

export interface FrozenMoney {
  accountAmount: Micros;
  counterAmount: Micros | null;
  fxRate: number;
}

export const frozenMoney = (input: FrozenMoneyInput): FrozenMoney => ({
  accountAmount: inAccountCurrency({
    amount: input.amount,
    currency: input.currency,
    accountCurrency: input.accountCurrency,
    rate: input.rateTo(input.accountCurrency),
  }),
  counterAmount:
    input.counterCurrency === null
      ? null
      : input.received != null && input.received !== 0
        ? microsFromRaw(Math.round(Math.abs(input.received)))
        : inAccountCurrency({
            amount: -input.amount,
            currency: input.currency,
            accountCurrency: input.counterCurrency,
            rate: input.rateTo(input.counterCurrency),
          }),
  fxRate:
    input.currency.toUpperCase() === input.baseCurrency.toUpperCase()
      ? 1
      : input.rateTo(input.baseCurrency),
});
