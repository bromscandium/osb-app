export const moneyRoles = ['income', 'expense', 'transfer'] as const;
export type MoneyRole = (typeof moneyRoles)[number];

export type MoneyColors = Record<MoneyRole, string | null>;

const HEX = /^#[0-9a-f]{6}$/i;

export const emptyMoneyColors = (): MoneyColors => ({
  income: null,
  expense: null,
  transfer: null,
});

export const asMoneyColor = (
  value: string | null | undefined,
): string | null =>
  typeof value === 'string' && HEX.test(value) ? value.toUpperCase() : null;

export const chosenColors = (
  colors: MoneyColors,
): Partial<Record<MoneyRole, string>> => {
  const chosen: Partial<Record<MoneyRole, string>> = {};

  for (const role of moneyRoles) {
    const color = colors[role];
    if (color !== null) chosen[role] = color;
  }

  return chosen;
};

export const isCustomised = (colors: MoneyColors): boolean =>
  moneyRoles.some((role) => colors[role] !== null);
