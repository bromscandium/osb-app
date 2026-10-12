import { microsFromRaw, type Micros } from '@/lib/money';
import type { TransactionType } from '@/lib/db';

export interface FlowRow {
  type: TransactionType;
  amount: number;
  fxRate: number;
  accountTypeId: string | null;
  accountSpendable: boolean | null;
  counterAccountTypeId: string | null;
  counterAccountSpendable: boolean | null;
  fee?: number | null;
  feeFxRate?: number | null;
}

export interface Flow {
  incoming: Micros;
  outgoing: Micros;
  net: Micros;
}

const EMPTY: Flow = {
  incoming: microsFromRaw(0),
  outgoing: microsFromRaw(0),
  net: microsFromRaw(0),
};

const inWallet = (
  typeId: string | null,
  own: boolean | null,
  spendable: ReadonlySet<string>,
): boolean => own ?? (typeId !== null && spendable.has(typeId));

export const flowOf = (
  rows: readonly FlowRow[],
  spendable: ReadonlySet<string>,
): Flow => {
  let incoming = 0;
  let outgoing = 0;

  for (const row of rows) {
    const from = inWallet(row.accountTypeId, row.accountSpendable, spendable);

    const to = inWallet(
      row.counterAccountTypeId,
      row.counterAccountSpendable,
      spendable,
    );

    if (from && row.fee != null)
      outgoing += Math.abs(row.fee * (row.feeFxRate ?? 1));

    if (row.type === 'transfer') {
      if (from === to) continue;

      const moved = Math.abs(row.amount * row.fxRate);

      if (from) outgoing += moved;
      else incoming += moved;

      continue;
    }

    if (!from) continue;

    const moved = row.amount * row.fxRate;

    if (moved < 0) outgoing += Math.abs(moved);
    else incoming += moved;
  }

  if (incoming === 0 && outgoing === 0) return EMPTY;

  return {
    incoming: microsFromRaw(Math.round(incoming)),
    outgoing: microsFromRaw(Math.round(outgoing)),
    net: microsFromRaw(Math.round(incoming - outgoing)),
  };
};
