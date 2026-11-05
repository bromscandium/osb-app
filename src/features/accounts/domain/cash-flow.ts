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

const feeOut = (row: FlowRow, from: boolean): number =>
  from && row.fee != null ? Math.abs(row.fee * (row.feeFxRate ?? 1)) : 0;

const transferFlow = (
  row: FlowRow,
  from: boolean,
  to: boolean,
): readonly [number, number] => {
  if (from === to) return [0, 0];

  const moved = Math.abs(row.amount * row.fxRate);

  return from ? [0, moved] : [moved, 0];
};

const ownFlow = (row: FlowRow, from: boolean): readonly [number, number] => {
  if (!from) return [0, 0];

  const moved = row.amount * row.fxRate;

  return moved < 0 ? [0, Math.abs(moved)] : [moved, 0];
};

const rowFlow = (
  row: FlowRow,
  spendable: ReadonlySet<string>,
): readonly [number, number] => {
  const from = inWallet(row.accountTypeId, row.accountSpendable, spendable);
  const to = inWallet(
    row.counterAccountTypeId,
    row.counterAccountSpendable,
    spendable,
  );
  const [incoming, outgoing] =
    row.type === 'transfer' ? transferFlow(row, from, to) : ownFlow(row, from);

  return [incoming, outgoing + feeOut(row, from)];
};

export const flowOf = (
  rows: readonly FlowRow[],
  spendable: ReadonlySet<string>,
): Flow => {
  let incoming = 0;
  let outgoing = 0;

  for (const row of rows) {
    const [into, out] = rowFlow(row, spendable);

    incoming += into;
    outgoing += out;
  }

  if (incoming === 0 && outgoing === 0) return EMPTY;

  return {
    incoming: microsFromRaw(Math.round(incoming)),
    outgoing: microsFromRaw(Math.round(outgoing)),
    net: microsFromRaw(Math.round(incoming - outgoing)),
  };
};
