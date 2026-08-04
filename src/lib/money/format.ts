import { fromMicros, type Micros } from './micros';

export const DEFAULT_BASE_CURRENCY = 'UAH';

interface FormatOptions {
  locale?: string;
  signDisplay?: Intl.NumberFormatOptions['signDisplay'];
  maximumFractionDigits?: number;
}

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

  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    signDisplay,
    minimumFractionDigits: 0,
    maximumFractionDigits,
  }).format(fromMicros(amount));
};

export const formatAmountInput = (amount: Micros): string =>
  fromMicros(amount).toFixed(2);

export const parseAmountInput = (input: string): number | null => {
  const normalised = input.replace(',', '.').replace(/\s/g, '');
  if (normalised === '' || normalised === '.') return null;

  const parsed = Number(normalised);
  return Number.isFinite(parsed) ? parsed : null;
};
