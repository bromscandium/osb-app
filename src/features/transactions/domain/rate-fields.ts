const same = (left: string | null, right: string | null): boolean =>
  left !== null && right !== null && left.toUpperCase() === right.toUpperCase();

export interface RateTargetsInput {
  currency: string;
  accountCurrency: string | null;
  baseCurrency: string;
}

export interface RateTargets {
  account: string | null;
  base: string | null;
}

export const rateTargets = (input: RateTargetsInput): RateTargets => {
  const account = same(input.accountCurrency, input.currency)
    ? null
    : input.accountCurrency;

  const base = same(input.baseCurrency, input.currency)
    ? null
    : same(input.baseCurrency, account)
      ? null
      : input.baseCurrency;

  return { account, base };
};

const DECIMALS = 6;

export const rateText = (value: number): string => {
  if (!Number.isFinite(value) || value === 0) return '';

  const fixed = value.toFixed(DECIMALS);

  return fixed.includes('.')
    ? fixed.replace(/0+$/, '').replace(/\.$/, '')
    : fixed;
};

export interface RateResolverInput {
  accountRate: number | null;
  baseRate: number | null;
  accountCurrency: string;
  baseCurrency: string;
  live: (currency: string) => number;
}

export const rateResolver =
  (input: RateResolverInput) =>
  (currency: string): number => {
    if (input.accountRate !== null && same(currency, input.accountCurrency))
      return input.accountRate;

    if (input.baseRate !== null && same(currency, input.baseCurrency))
      return input.baseRate;

    return input.live(currency);
  };

export const appliedRate = (amount: number, converted: number): number =>
  amount === 0 ? 0 : Math.abs(converted / amount);

export const invertText = (text: string): string => {
  const value = Number(text.replace(',', '.'));

  return Number.isFinite(value) && value > 0 ? rateText(1 / value) : '';
};
