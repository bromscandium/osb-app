import { microsFromRaw, type Micros } from '@/lib/money';
import type { AccountGroup } from '@/lib/db/schema/account-types';

export interface BalanceInput {
  openingBalance: number;
  movement: number;
  counterMovement: number;
}

/**
 * Every row already carries what it did to this account, in the money this
 * account holds, frozen at the rate of the day it was written. A balance is
 * therefore addition and nothing else. Reaching for today's rate here made
 * yesterday's spending drift overnight.
 */
export const accountBalance = (input: BalanceInput): Micros =>
  microsFromRaw(
    Math.round(input.openingBalance + input.movement + input.counterMovement),
  );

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
