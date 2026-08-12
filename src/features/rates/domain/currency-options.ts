import type { Option } from '@/components/choice/OptionList';
import { currencyName } from '@/features/rates/domain/currency-names';

export interface CurrencyRow {
  code: string;
  name: string;
}

export const currencyOptions = (
  rows: readonly CurrencyRow[],
  locale: string,
): Option<string>[] =>
  [...rows]
    .sort((a, b) => a.code.localeCompare(b.code))
    .map((row) => ({
      value: row.code,
      label: row.code,
      hint:
        currencyName(row.code, locale) ??
        (row.name === row.code ? undefined : row.name),
    }));
