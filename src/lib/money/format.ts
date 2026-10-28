import { fromMicros, microsFromRaw, type Micros } from './micros';

export const DEFAULT_BASE_CURRENCY = 'UAH';

interface FormatOptions {
  locale?: string;
  signDisplay?: Intl.NumberFormatOptions['signDisplay'];
  maximumFractionDigits?: number;
}

const formatters = new Map<string, Intl.NumberFormat>();

const formatterFor = (
  locale: string,
  currency: string,
  signDisplay: Intl.NumberFormatOptions['signDisplay'],
  maximumFractionDigits: number,
): Intl.NumberFormat => {
  const key = `${locale}|${currency}|${signDisplay}|${maximumFractionDigits}`;
  const known = formatters.get(key);
  // Stryker disable next-line ConditionalExpression: a cache hit and a fresh formatter format alike; the cache only spares rebuilding one per row
  if (known) return known;

  const made = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    signDisplay,
    maximumFractionDigits,
  });

  // Stryker disable next-line all: filling the cache changes speed, not output
  formatters.set(key, made);

  return made;
};

export const formatMoney = (
  amount: Micros,
  currency: string,
  options: FormatOptions = {},
): string => {
  const {
    locale = 'en',
    signDisplay = 'auto',
    maximumFractionDigits = 2,
  } = options;

  return formatterFor(
    locale,
    currency,
    signDisplay,
    maximumFractionDigits,
  ).format(fromMicros(amount));
};

export const formatUnsigned = (
  amount: Micros,
  currency: string,
  options: FormatOptions = {},
): string => formatMoney(microsFromRaw(Math.abs(amount)), currency, options);

export const formatAmountInput = (amount: Micros): string =>
  fromMicros(amount).toFixed(2);

export const parseAmountInput = (input: string): number | null => {
  const normalised = input.replace(',', '.').replace(/\s/g, '');
  if (normalised === '') return null;

  const parsed = Number(normalised);
  return Number.isFinite(parsed) ? parsed : null;
};
