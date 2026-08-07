export interface CurrencyTally {
  code: string | null;
  total: number;
}

const CODE = /^[A-Za-z]{3}$/;

/**
 * Bluecoins records the base currency in the first row of its settings table.
 * Counting which currency appears on the most accounts only guesses, and
 * guessed wrong for a ledger kept in euro but spent mostly in hryvnia.
 */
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
