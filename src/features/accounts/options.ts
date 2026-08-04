import type { Option } from '@/components/customs/CustomOptionList';

export interface AccountRow {
  id: string;
  name: string;
  currency: string;
  archived: boolean | null;
}

export interface AccountOptionSettings {
  /** Adds a leading entry standing for "any account", carrying this value. */
  anyValue?: string;
  anyLabel?: string;
  includeArchived?: boolean;
}

/**
 * Every picker that offers an account has to hide archived ones and show which
 * currency it holds. Five of them decided that separately, and two forgot the
 * currency.
 */
export const accountOptions = (
  rows: readonly AccountRow[],
  settings: AccountOptionSettings = {},
): Option<string>[] => {
  const usable = rows
    .filter((account) => settings.includeArchived || !account.archived)
    .map((account) => ({
      value: account.id,
      label: account.name,
      hint: account.currency,
    }));

  if (settings.anyValue === undefined) return usable;

  return [
    { value: settings.anyValue, label: settings.anyLabel ?? '' },
    ...usable,
  ];
};
