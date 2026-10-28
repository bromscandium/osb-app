import type { Option, OptionSection } from '@/components/choice/OptionList';

export interface AccountRow {
  id: string;
  name: string;
  currency: string;
  archived: boolean | null;
  icon?: string | null;
  color?: string | null;
  typeName?: string | null;
  typeIcon?: string | null;
}

export interface AccountOptionSettings {
  anyValue?: string;
  anyLabel?: string;
  includeArchived?: boolean;
}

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
      icon: account.icon ?? account.typeIcon ?? null,
      color: account.color ?? null,
    }));

  if (settings.anyValue === undefined) return usable;

  return [
    { value: settings.anyValue, label: settings.anyLabel ?? '' },
    ...usable,
  ];
};

const sectionOf = (
  account: AccountRow,
  title: string,
): OptionSection<string> => ({
  key: title,
  title,
  icon: account.typeIcon ?? null,
  data: [],
});

const optionOf = (account: AccountRow) => ({
  value: account.id,
  label: account.name,
  hint: account.currency,
  icon: account.icon ?? account.typeIcon ?? null,
  color: account.color ?? null,
});

export const accountSections = (
  rows: readonly AccountRow[],
  fallbackTitle: string,
  settings: AccountOptionSettings = {},
): OptionSection<string>[] => {
  const byType = new Map<string, OptionSection<string>>();

  for (const account of rows) {
    if (!settings.includeArchived && account.archived) continue;

    const title = account.typeName ?? fallbackTitle;
    const section = byType.get(title) ?? sectionOf(account, title);

    section.data.push(optionOf(account));
    byType.set(title, section);
  }

  return [...byType.values()];
};
