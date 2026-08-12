export interface CurrencyTally {
  code: string | null;
  total: number;
}

const CODE = /^[A-Za-z]{3}$/;

export const fydbBaseCurrency = (
  declared: string | null,
  accounts: readonly CurrencyTally[],
): string | null => {
  const stated = declared?.trim().toUpperCase();
  if (stated && CODE.test(stated)) return stated;

  const [dominant] = [...accounts]
    .filter((entry) => entry.code && CODE.test(entry.code.trim()))
    .sort((a, b) => b.total - a.total);

  return dominant?.code?.trim().toUpperCase() ?? null;
};
