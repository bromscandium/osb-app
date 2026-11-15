import { asIconName } from '@/components/icons/names';
import { paintOf } from '@/features/appearance/domain/entity-colors';
import { accountBalance } from '@/features/accounts/domain/balance';
import type {
  accountFacesQuery,
  accountListQuery,
  balancesAfterQuery,
} from '@/lib/db/repositories/accounts';
import type {
  splitGroupQuery,
  tagNamesForQuery,
  transactionQuery,
} from '@/lib/db/repositories/transactions';
import {
  formatMoney,
  formatUnsigned,
  fromMicros,
  microsFromRaw,
  type Micros,
} from '@/lib/money';
import { baseAmount } from '@/lib/money/base-amount';

import { rateLine, type DetailRow, type DetailSource } from './details';
import { directionOf, SPLIT_ICON, type DirectionTone } from './direction';
import { STATUS_MARKS, type StatusTone } from './status';

export type ViewedRow = Awaited<ReturnType<typeof transactionQuery>>[number];
export type AccountFace = Awaited<ReturnType<typeof accountFacesQuery>>[number];
export type BalanceReading = Awaited<
  ReturnType<typeof balancesAfterQuery>
>[number];
export type StandingAccount = Awaited<
  ReturnType<typeof accountListQuery>
>[number];
export type SplitSibling = Awaited<ReturnType<typeof splitGroupQuery>>[number];
export type TagName = Awaited<ReturnType<typeof tagNamesForQuery>>[number];

export type Palette = Record<StatusTone | DirectionTone | 'primary', string>;

export const ownAccountIds = (row: ViewedRow | null): string[] =>
  row
    ? [row.accountId, row.counterAccountId].filter(
        (one): one is string => one !== null,
      )
    : [];

export const fullDate = (value: string, locale: string): string =>
  new Intl.DateTimeFormat(locale, {
    dateStyle: 'full',
    timeStyle: 'short',
  }).format(new Date(value));

export const categoryLine = (row: ViewedRow): string | null =>
  row.parentCategoryName
    ? `${row.parentCategoryName} › ${row.categoryName ?? ''}`
    : row.categoryName;

export const accountRateOf = (
  row: ViewedRow,
  accountCurrency: string | null,
): number | null => {
  const charged = row.accountAmount === null ? 0 : Math.abs(row.accountAmount);
  const spent = Math.abs(row.amount);

  return accountCurrency === null ||
    accountCurrency === row.currency ||
    charged === 0 ||
    spent === 0
    ? null
    : charged / spent;
};

const balanceLine = (
  balances: readonly BalanceReading[],
  accountId: string | null,
  locale: string,
): string | null => {
  const reading = balances.find((one) => one.id === accountId);

  return reading
    ? formatMoney(accountBalance(reading), reading.currency, { locale })
    : null;
};

const movementOn = (row: ViewedRow, accountId: string | null): number => {
  if (accountId === row.counterAccountId && accountId !== row.accountId) {
    return row.counterAmount ?? 0;
  }

  const fee = Math.abs(row.feeAccountAmount ?? row.fee ?? 0);

  return (row.accountAmount ?? row.amount) - fee;
};

const balanceBeforeOf = (
  row: ViewedRow,
  balances: readonly BalanceReading[],
  accountId: string | null,
  locale: string,
): string | null => {
  const reading = balances.find((one) => one.id === accountId);

  return reading
    ? formatMoney(
        microsFromRaw(accountBalance(reading) - movementOn(row, accountId)),
        reading.currency,
        { locale },
      )
    : null;
};

export const balanceBeforeLine = (
  row: ViewedRow,
  balances: readonly BalanceReading[],
  locale: string,
): string | null =>
  [
    balanceBeforeOf(row, balances, row.accountId, locale),
    row.type === 'transfer'
      ? balanceBeforeOf(row, balances, row.counterAccountId, locale)
      : null,
  ]
    .filter((one): one is string => one !== null)
    .join(' / ') || null;

export const balanceAfterLine = (
  row: ViewedRow,
  balances: readonly BalanceReading[],
  locale: string,
): string | null =>
  [
    balanceLine(balances, row.accountId, locale),
    row.type === 'transfer'
      ? balanceLine(balances, row.counterAccountId, locale)
      : null,
  ]
    .filter((one): one is string => one !== null)
    .join(' / ') || null;

const feeLine = (
  row: ViewedRow,
  accountCurrency: string | null,
  locale: string,
): string | null => {
  if (row.fee === null || row.feeCurrency === null) return null;

  const charged =
    accountCurrency === null ||
    accountCurrency === row.feeCurrency ||
    row.feeAccountAmount === null
      ? []
      : [
          formatUnsigned(microsFromRaw(row.feeAccountAmount), accountCurrency, {
            locale,
          }),
        ];

  return [
    formatUnsigned(microsFromRaw(row.fee), row.feeCurrency, { locale }),
    ...charged,
  ].join(' · ');
};

const receivedLine = (row: ViewedRow, locale: string): string | null =>
  row.counterAmount === null
    ? null
    : formatUnsigned(microsFromRaw(row.counterAmount), row.currency, {
        locale,
      });

const baseLine = (
  row: ViewedRow,
  baseCurrency: string,
  locale: string,
): string | null =>
  row.currency === baseCurrency
    ? null
    : formatUnsigned(baseAmount(row, baseCurrency), baseCurrency, { locale });

const rateOf = (
  row: ViewedRow,
  accountCurrency: string | null,
  baseCurrency: string,
  flipped: boolean,
): string | null => {
  const accountRate = accountRateOf(row, accountCurrency);

  if (accountRate === null) {
    return row.currency === baseCurrency || !row.fxRate
      ? null
      : rateLine(row.currency, baseCurrency, row.fxRate, flipped);
  }

  return rateLine(
    row.currency,
    accountCurrency ?? baseCurrency,
    accountRate,
    flipped,
  );
};

const accountLine = (
  row: ViewedRow,
  account: string | null,
  counter: string | null,
): string | null =>
  row.type === 'transfer' && account && counter
    ? `${account} → ${counter}`
    : account;

export interface SourceContext {
  locale: string;
  baseCurrency: string;
  accountCurrency: string | null;
  flipped: boolean;
  account: string | null;
  counterAccount: string | null;
  balanceBefore: string | null;
  balanceAfter: string | null;
  tags: string;
  status: string;
  recurrence: string | null;
}

export const viewSource = (
  row: ViewedRow,
  context: SourceContext,
): DetailSource => {
  const { locale, baseCurrency, accountCurrency } = context;

  return {
    ownAmount: formatUnsigned(microsFromRaw(row.amount), row.currency, {
      locale,
    }),
    baseAmount: baseLine(row, baseCurrency, locale),
    received: receivedLine(row, locale),
    fee: feeLine(row, accountCurrency, locale),
    rate: rateOf(row, accountCurrency, baseCurrency, context.flipped),
    account: accountLine(row, context.account, context.counterAccount),
    balanceBefore: context.balanceBefore,
    balanceAfter: context.balanceAfter,
    category: categoryLine(row),
    tags: context.tags,
    when: fullDate(row.occurredAt, locale),
    status: context.status,
    recurrence: context.recurrence,
    note: row.note,
  };
};

export interface DecorContext {
  row: ViewedRow;
  split: boolean;
  mine: AccountFace | null;
  counter: AccountFace | null;
  tags: readonly TagName[];
  palette: Palette;
}

type Decorate = (detail: DetailRow, context: DecorContext) => DetailRow;

const TRANSFER_PAINTED = / → | \/ /;

const transferPaint = (
  detail: DetailRow,
  { row, mine, counter }: DecorContext,
): DetailRow =>
  row.type === 'transfer' && TRANSFER_PAINTED.test(detail.value)
    ? {
        ...detail,
        tint: undefined,
        paint: [mine?.color ?? null, counter?.color ?? null],
      }
    : detail;

const DECORATIONS: Partial<Record<string, Decorate>> = {
  status: (detail, { row, palette }) => {
    const mark = STATUS_MARKS.find((one) => one.status === row.status);

    return mark
      ? { ...detail, icon: mark.icon, tint: palette[mark.tone] }
      : detail;
  },
  category: (detail, { row, split, palette }) =>
    split
      ? { ...detail, icon: SPLIT_ICON, tint: palette.primary }
      : {
          ...detail,
          icon: asIconName(row.categoryIcon) ?? detail.icon,
          tint: row.categoryColor ?? palette.primary,
        },
  account: (detail, context) =>
    transferPaint(
      {
        ...detail,
        icon: asIconName(context.mine?.icon ?? null) ?? detail.icon,
        tint: context.mine?.color ?? context.palette.primary,
      },
      context,
    ),
  balanceBefore: transferPaint,
  balanceAfter: transferPaint,
  tags: (detail, { tags }) => ({
    ...detail,
    chips: tags.map((tag) => ({
      key: tag.tagId,
      label: tag.name,
      color: paintOf(tag),
    })),
  }),
  ownAmount: (detail, { row, palette }) => {
    const way = directionOf(row.type, row.amount);

    return { ...detail, tint: palette[way.tone], mark: way.icon };
  },
};

export const decorateDetails = (
  details: readonly DetailRow[],
  context: DecorContext,
): DetailRow[] =>
  details.map((detail) => DECORATIONS[detail.id]?.(detail, context) ?? detail);

export const correctionMovement = (
  standing: StandingAccount | null,
  row: ViewedRow,
): number =>
  (standing?.movement ?? 0) +
  (standing?.counterMovement ?? 0) -
  (row.accountAmount ?? 0) -
  (row.counterAmount ?? 0);

export const draftPartsOf = (parts: readonly SplitSibling[]) => ({
  parts: parts.map((part) => ({
    amount: Math.abs(fromMicros(microsFromRaw(part.amount))),
    income: part.amount > 0,
    categoryId: part.categoryId,
    accountId: part.accountId,
    note: part.note,
  })),
  faces: parts.map((part) => ({
    accountCurrency: part.accountCurrency,
    rate:
      part.accountAmount === null || part.amount === 0
        ? 1
        : Math.abs(part.accountAmount / part.amount),
    categoryName: part.categoryName,
    categoryIcon: part.categoryIcon,
    categoryColor: part.categoryColor,
    accountName: part.accountName,
  })),
  total: Math.abs(
    fromMicros(
      microsFromRaw(parts.reduce((sum, part) => sum + Number(part.amount), 0)),
    ),
  ),
});

export const ledgerPointOf = (row: ViewedRow | null) => ({
  occurredAt: row?.occurredAt ?? '',
  createdAt: row?.createdAt ?? '',
  id: row?.id ?? '',
});

export interface Loaded {
  row: ViewedRow | null;
  faces: unknown;
  tagRows: unknown;
  lines: unknown;
  groupId: string | null;
  siblings: unknown;
  balances: unknown;
}

export const viewReady = (loaded: Loaded): boolean =>
  loaded.row !== null &&
  [loaded.faces, loaded.tagRows, loaded.lines].every(
    (one) => one !== undefined,
  ) &&
  (loaded.groupId === null || loaded.siblings !== undefined) &&
  (loaded.row.status !== 'accepted' || loaded.balances !== undefined);

export const chargedFee = (
  row: Pick<ViewedRow, 'fee' | 'feeCurrency'>,
): { amount: Micros; currency: string } | null =>
  row.fee === null || row.fee === 0 || row.feeCurrency === null
    ? null
    : { amount: microsFromRaw(row.fee), currency: row.feeCurrency };

export const balanceLines = (
  row: ViewedRow,
  balances: readonly BalanceReading[],
  locale: string,
) => ({
  balanceBefore: balanceBeforeLine(row, balances, locale),
  balanceAfter: balanceAfterLine(row, balances, locale),
});
