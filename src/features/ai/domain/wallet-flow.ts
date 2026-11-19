import type { CategoryRow } from '@/features/calendar/domain/by-category';
import { fromMicros, microsFromRaw } from '@/lib/money';

import type { BalanceRow, Ledger, ToolSettings } from './tool-answers';
import type { ToolCall } from './tools';

interface Flow {
  earned: number;
  spent: number;
  moved: number;
}

const valueOf = (row: CategoryRow): number =>
  fromMicros(microsFromRaw(row.amount));

const touches = (row: CategoryRow, id: string): boolean =>
  row.accountId === id || row.counterAccountId === id;

const signedFor = (row: CategoryRow, id: string): number =>
  row.counterAccountId === id && row.accountId !== id
    ? -valueOf(row)
    : valueOf(row);

const flowOf = (rows: readonly CategoryRow[], id: string): Flow =>
  rows.reduce<Flow>(
    (held, row) => {
      const value = signedFor(row, id);

      if (row.type === 'transfer')
        return { ...held, moved: held.moved + value };
      if (value >= 0) return { ...held, earned: held.earned + value };

      return { ...held, spent: held.spent + value };
    },
    { earned: 0, spent: 0, moved: 0 },
  );

const net = (flow: Flow): number => flow.earned + flow.spent + flow.moved;

const fixed = (value: number, currency: string): string =>
  `${value.toFixed(2)} ${currency}`;

const accountFor = (ledger: Ledger, call: ToolCall): BalanceRow | undefined => {
  const wanted = (call.account ?? '').toLocaleLowerCase();

  return ledger.accounts.find(
    (row) => row.id && row.name.toLocaleLowerCase().includes(wanted),
  );
};

export const walletFlow = (
  call: ToolCall,
  ledger: Ledger,
  settings: ToolSettings,
): string => {
  const account = accountFor(ledger, call);
  if (!account?.id || !call.account) return 'walletFlow needs an account name.';

  const id = account.id;
  const from = call.from ?? `${settings.today.slice(0, 7)}-01`;
  const to = call.to ?? settings.today;
  const mine = ledger.rows.filter((row) => touches(row, id));
  const day = (row: CategoryRow) => row.occurredAt.slice(0, 10);

  const inside = flowOf(
    mine.filter((row) => day(row) >= from && day(row) <= to),
    id,
  );
  const after = flowOf(
    mine.filter((row) => day(row) > to),
    id,
  );
  const now = fromMicros(microsFromRaw(account.balance));
  const end = now - net(after);
  const currency = account.currency;

  return [
    `${account.name}, ${from} to ${to}:`,
    `at the start ${fixed(end - net(inside), currency)}`,
    `came in ${fixed(inside.earned, currency)}`,
    `went out ${fixed(Math.abs(inside.spent), currency)}`,
    `transfers ${fixed(inside.moved, currency)}`,
    `at the end ${fixed(end, currency)}`,
  ].join('\n');
};
