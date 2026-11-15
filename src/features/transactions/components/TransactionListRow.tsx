import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import type { RowTag } from '../domain/tag-line';
import { paintOf } from '@/features/appearance/domain/entity-colors';
import { Pressable, View } from 'react-native';

import { asIconName } from '@/components/icons/names';
import { EntityBadge } from '@/components/rows/EntityBadge';
import { PairBadge, type BadgeSide } from '@/components/rows/PairBadge';
import { Icon } from '@/components/icons/Icon';
import { useTheme } from '@/lib/theme';
import { Text } from '@/components/ui/Text';
import { TransactionAmount } from '@/features/transactions/components/TransactionAmount';
import { type TransactionRow } from '@/features/transactions/domain/grouping';
import {
  isNamedByType,
  badgeFallbackFor,
  SPLIT_ICON,
} from '@/features/transactions/domain/direction';
import type { TransactionStatus } from '@/lib/db/schema/transactions';
import { baseAmount, isBaseCurrency } from '@/lib/money/base-amount';
import { formatUnsigned, microsFromRaw } from '@/lib/money';
import { LAYOUT } from '@/config/spacing';
import { cn } from '@/lib/cn';
import { logRow } from '@/lib/log/ui';
import {
  pendingOf,
  rowBadgeName,
  rowSubtitle,
  rowTitle,
} from '@/features/transactions/domain/row-text';

const SELECT_AFTER_MS = 200;

interface Props {
  row: TransactionRow & {
    splitParts?: number;
    splitCategories?: string[];
    status?: TransactionStatus;
  };
  locale: string;
  baseCurrency: string;
  counterAccountName?: string | null;
  fromAccount?: BadgeSide | null;
  toAccount?: BadgeSide | null;
  tags?: readonly RowTag[];
  chosen?: boolean;
  onPress: (id: string) => void;
  onLongPress?: (id: string) => void;
  list?: string;
  index?: number;
}

const RowBadge = ({
  row,
  chosen,
  split,
  pending,
  fromAccount,
  toAccount,
}: {
  row: Props['row'];
  chosen: boolean;
  split: boolean;
  pending: TransactionStatus | null;
  fromAccount: BadgeSide | null;
  toAccount: BadgeSide | null;
}) => {
  const theme = useTheme();

  if (chosen)
    return (
      <View className="h-8 w-8 items-center justify-center rounded-full bg-primary">
        <Icon name="Check" size={18} color={theme.background} />
      </View>
    );

  if (split)
    return (
      <View className="h-8 w-8 items-center justify-center rounded-full bg-muted">
        <Icon name={SPLIT_ICON} size={18} color={theme.primary} />
      </View>
    );

  if (row.type === 'transfer' && fromAccount && toAccount)
    return (
      <PairBadge
        from={fromAccount}
        to={toAccount}
        fallback={badgeFallbackFor(row.type)}
        size={32}
      />
    );

  return (
    <EntityBadge
      name={rowBadgeName(row)}
      icon={asIconName(row.categoryIcon ?? null)}
      color={
        pending === 'draft'
          ? theme.mutedForeground
          : (row.categoryColor ?? null)
      }
      fallback={badgeFallbackFor(row.type)}
      size={32}
    />
  );
};

const PendingPill = ({ pending }: { pending: TransactionStatus }) => {
  const { t } = useTranslation();
  const theme = useTheme();
  const pendingTone =
    pending === 'draft' ? theme.mutedForeground : theme.destructive;

  return (
    <View
      className="rounded-md px-1.5 py-0.5"
      style={{ backgroundColor: `${pendingTone}26` }}
    >
      <Text variant="caption" style={{ color: pendingTone }}>
        {t(`transactions.statuses.${pending}`)}
      </Text>
    </View>
  );
};

const SplitPill = ({ parts }: { parts: number | undefined }) => {
  const { t } = useTranslation();

  return (
    <View className="rounded-md bg-secondary px-1.5 py-0.5">
      <Text variant="caption" tone="primary">
        {`${t('transactions.split')} | ${String(parts ?? 0)}`}
      </Text>
    </View>
  );
};

const AmountColumn = ({
  row,
  locale,
  baseCurrency,
}: {
  row: Props['row'];
  locale: string;
  baseCurrency: string;
}) => (
  <View className="items-end">
    <TransactionAmount
      type={row.type}
      draft={row.status === 'draft'}
      amount={baseAmount(row, baseCurrency)}
      currency={baseCurrency}
      locale={locale}
    />

    {isBaseCurrency(row, baseCurrency) ? null : (
      <Text variant="caption" numberOfLines={1}>
        {formatUnsigned(microsFromRaw(row.amount), row.currency, {
          locale,
        })}
      </Text>
    )}
  </View>
);

const RowText = ({
  row,
  split,
  pending,
  counterAccountName,
  tags,
}: {
  row: Props['row'];
  split: boolean;
  pending: TransactionStatus | null;
  counterAccountName: string | null | undefined;
  tags: readonly RowTag[];
}) => {
  const { t } = useTranslation();

  return (
    <View className="flex-1 gap-0.5">
      <Text numberOfLines={1}>
        {rowTitle(
          row,
          isNamedByType(row.type) ? t(`transactions.type.${row.type}`) : '—',
        )}
      </Text>

      <View className="flex-row items-center gap-2">
        {pending ? <PendingPill pending={pending} /> : null}

        {split ? <SplitPill parts={row.splitParts} /> : null}

        <Text variant="caption" numberOfLines={1} className="flex-1">
          {rowSubtitle(row, counterAccountName, split)}
        </Text>
      </View>

      {tags.length > 0 ? (
        <Text variant="caption" numberOfLines={1}>
          {tags.map((tag, at) => (
            <Text
              key={tag.name}
              variant="caption"
              style={{ color: paintOf(tag) }}
            >
              {at > 0 ? ' · ' : ''}
              {tag.name}
            </Text>
          ))}
        </Text>
      ) : null}
    </View>
  );
};

const TransactionRowView = ({
  row,
  locale,
  baseCurrency,
  counterAccountName,
  fromAccount = null,
  toAccount = null,
  tags = [],
  chosen = false,
  onPress,
  onLongPress,
  list = 'transactions',
  index = -1,
}: Props) => {
  const split = (row.splitParts ?? 1) > 1;
  const pending = pendingOf(row.status);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: chosen }}
      onPress={() => {
        logRow(list, index);
        onPress(row.id);
      }}
      onLongPress={onLongPress ? () => onLongPress(row.id) : undefined}
      delayLongPress={SELECT_AFTER_MS}
      className={cn(
        'flex-row items-center py-3 active:opacity-70',
        pending === 'draft' && '-mx-4 bg-secondary/40 px-4',
        LAYOUT.inlineGap,
      )}
    >
      <RowBadge
        row={row}
        chosen={chosen}
        split={split}
        pending={pending}
        fromAccount={fromAccount}
        toAccount={toAccount}
      />

      <RowText
        row={row}
        split={split}
        pending={pending}
        counterAccountName={counterAccountName}
        tags={tags}
      />

      <AmountColumn row={row} locale={locale} baseCurrency={baseCurrency} />
    </Pressable>
  );
};

export const TransactionListRow = memo(TransactionRowView);
