import { microsFromRaw, type Micros } from '@/lib/money';
import { baseAmount, feeInBase } from '@/lib/money/base-amount';
import type { TransactionType } from '@/lib/db';

export interface FlowRow {
  type: TransactionType;
  amount: number;
  currency: string;
  fxRate: number;
  accountTypeId: string | null;
  accountSpendable: boolean | null;
  counterAccountTypeId: string | null;
  counterAccountSpendable: boolean | null;
  fee?: number | null;
  feeCurrency?: string | null;
  feeFxRate?: number | null;
}

export interface Flow {
  incoming: Micros;
  outgoing: Micros;
  net: Micros;
}

const inWallet = (
  typeId: string | null,
  own: boolean | null,
  spendable: ReadonlySet<string>,
): boolean =>
  // Stryker disable next-line ConditionalExpression: a Set of type ids never holds null, so skipping the null check gives the same answer
  own ?? (typeId !== null && spendable.has(typeId));

const feeOut = (row: FlowRow, from: boolean, base: string): number =>
  from ? Number(feeInBase(row, base)) : 0;

const transferFlow = (
  moved: number,
  from: boolean,
  to: boolean,
): readonly [number, number] => {
  if (from === to) return [0, 0];

  return from ? [0, Math.abs(moved)] : [Math.abs(moved), 0];
};

const ownFlow = (moved: number, from: boolean): readonly [number, number] => {
  if (!from) return [0, 0];

  // Stryker disable next-line EqualityOperator: a zero amount moves nothing either way, so < and <= agree
  return moved < 0 ? [0, Math.abs(moved)] : [moved, 0];
};

const rowFlow = (
  row: FlowRow,
  spendable: ReadonlySet<string>,
  base: string,
): readonly [number, number] => {
  const from = inWallet(row.accountTypeId, row.accountSpendable, spendable);
  const to = inWallet(
    row.counterAccountTypeId,
    row.counterAccountSpendable,
    spendable,
  );
  const moved = Number(baseAmount(row, base));
  const [incoming, outgoing] =
    row.type === 'transfer'
      ? transferFlow(moved, from, to)
      : ownFlow(moved, from);

  return [incoming, outgoing + feeOut(row, from, base)];
};

export const flowOf = (
  rows: readonly FlowRow[],
  spendable: ReadonlySet<string>,
  base: string,
): Flow => {
  let incoming = 0;
  let outgoing = 0;

  for (const row of rows) {
    const [into, out] = rowFlow(row, spendable, base);

    incoming += into;
    outgoing += out;
  }

  return {
    incoming: microsFromRaw(Math.round(incoming)),
    outgoing: microsFromRaw(Math.round(outgoing)),
    net: microsFromRaw(Math.round(incoming - outgoing)),
  };
};
