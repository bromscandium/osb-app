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

export interface FrozenFeeInput {
  fee: number | null;
  feeCurrency: string | null;
  baseCurrency: string;
  accountCurrency: string;
  rateTo: (from: string, to: string) => number;
}

export interface FrozenFee {
  fee: Micros | null;
  feeCurrency: string | null;
  feeAccountAmount: Micros | null;
  feeFxRate: number | null;
}

const NO_FEE: FrozenFee = {
  fee: null,
  feeCurrency: null,
  feeAccountAmount: null,
  feeFxRate: null,
};

const sameCurrency = (left: string, right: string): boolean =>
  left.toUpperCase() === right.toUpperCase();

export const frozenFee = (input: FrozenFeeInput): FrozenFee => {
  if (input.fee === null || input.fee === 0) return NO_FEE;

  const magnitude = Math.abs(Math.round(input.fee));
  const currency = input.feeCurrency ?? input.accountCurrency;

  return {
    fee: microsFromRaw(magnitude),
    feeCurrency: currency,
    feeAccountAmount: inAccountCurrency({
      amount: magnitude,
      currency,
      accountCurrency: input.accountCurrency,
      rate: input.rateTo(currency, input.accountCurrency),
    }),
    feeFxRate: sameCurrency(currency, input.baseCurrency)
      ? 1
      : input.rateTo(currency, input.baseCurrency),
  };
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
