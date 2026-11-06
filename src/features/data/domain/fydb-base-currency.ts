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

  // Stryker disable next-line OptionalChaining: the filter above keeps only entries with a code, so a found dominant always has one
  return dominant?.code?.trim().toUpperCase() ?? null;
};

type BaseQuery = <T extends Record<string, string | number | null>>(
  sql: string,
) => T[];

export const readFydbBaseCurrency = (query: BaseQuery): string | null => {
  const [declared] = query<{ defaultSettings: string | null }>(
    'SELECT defaultSettings FROM SETTINGSTABLE WHERE settingsTableID = 1',
  );

  const tallies = query<{ code: string | null; total: number }>(
    `SELECT accountCurrency AS code, count(*) AS total
       FROM ACCOUNTSTABLE
       WHERE accountCurrency IS NOT NULL
       GROUP BY accountCurrency
       ORDER BY total DESC`,
  );

  return fydbBaseCurrency(declared?.defaultSettings ?? null, tallies);
};
