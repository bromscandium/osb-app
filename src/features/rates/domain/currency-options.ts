import type { Option } from '@/components/choice/OptionList';

export interface CurrencyRow {
  code: string;
  name: string;
}

const readable = (rate: number): string =>
  rate < 0.01 ? rate.toPrecision(4) : rate.toFixed(4);

export const currencyOptions = (
  rows: readonly CurrencyRow[],
  rateFor: (code: string) => number | undefined,
): Option<string>[] =>
  [...rows]
    .sort((a, b) => a.code.localeCompare(b.code))
    .map((row) => {
      const rate = rateFor(row.code);

      return {
        value: row.code,
        label: row.code,
        hint: row.name,
        mark: row.code,
        trailing: rate === undefined ? undefined : readable(rate),
      };
    });
