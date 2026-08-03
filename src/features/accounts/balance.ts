import { microsFromRaw, type Micros } from '@/lib/money';
import type { AccountGroup } from '@/lib/db/schema/account-types';

export interface BalanceInput {
  accountId: string;
  openingBalance: number;
  /** Sum of `amount` for transactions whose `accountId` is this account. */
  outgoing: number;
  /** Sum of `amount` for transfers whose `counterAccountId` is this account. */
  incoming: number;
}

/**
 * A transfer is stored once, on the source account, with a negative amount.
 * The destination account therefore has to add the same amount back with the
 * sign flipped, or money vanishes from the totals.
 */
export const accountBalance = (input: BalanceInput): Micros =>
  microsFromRaw(input.openingBalance + input.outgoing - input.incoming);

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
