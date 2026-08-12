import { microsFromRaw, type Micros } from '@/lib/money';
import type { AccountGroup } from '@/lib/db/schema/account-types';

export interface BalanceInput {
  accountId: string;
  openingBalance: number;

  outgoing: number;
  outgoingInBase: number;

  incoming: number;
  incomingInBase: number;

  baseToAccount: number;
}

/**
 * A row kept in the account's own currency is counted as written. A row in any
 * other currency is stored with the rate that turns it into the base currency,
 * so it comes back through the rate from the base into this account's.
 * Crediting a hryvnia account with the euro figure of a transfer was the whole
 * of the bug this exists to prevent.
 */
export const accountBalance = (input: BalanceInput): Micros => {
  const foreign =
    (input.outgoingInBase - input.incomingInBase) * input.baseToAccount;

  return microsFromRaw(
    Math.round(
      input.openingBalance + input.outgoing - input.incoming + foreign,
    ),
  );
};

export interface NetWorthRow {
  group: AccountGroup;
  balance: Micros;
  fxRate: number;
}

export interface NetWorth {
  assets: Micros;
  liabilities: Micros;
  total: Micros;
}

const converted = (row: NetWorthRow): number =>
  Math.round(row.balance * row.fxRate);

export const netWorth = (rows: readonly NetWorthRow[]): NetWorth => {
  let assets = 0;
  let liabilities = 0;

  for (const row of rows) {
    if (row.group === 'asset') assets += converted(row);
    else if (row.group === 'liability') liabilities += converted(row);
  }

  return {
    assets: microsFromRaw(assets),
    liabilities: microsFromRaw(liabilities),
    total: microsFromRaw(assets + liabilities),
  };
};
