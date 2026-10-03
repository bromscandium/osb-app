import { memo } from 'react';
import { useTranslation } from 'react-i18next';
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
  tagNames?: readonly string[];
  chosen?: boolean;
  onPress: (id: string) => void;
  onLongPress?: (id: string) => void;
}

const TransactionRowView = ({
  row,
  locale,
  baseCurrency,
  counterAccountName,
  fromAccount = null,
  toAccount = null,
  tagNames = [],
  chosen = false,
  onPress,
  onLongPress,
}: Props) => {
  const { t } = useTranslation();
  const theme = useTheme();
  const split = (row.splitParts ?? 1) > 1;
  const pending = row.status && row.status !== 'accepted' ? row.status : null;
  const pendingTone =
    pending === 'draft' ? theme.mutedForeground : theme.destructive;
  const drafted = pending === 'draft';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: chosen }}
      onPress={() => onPress(row.id)}
      onLongPress={onLongPress ? () => onLongPress(row.id) : undefined}
      delayLongPress={SELECT_AFTER_MS}
      className={cn(
        'flex-row items-center py-3 active:opacity-70',
        drafted && '-mx-4 bg-secondary/40 px-4',
        LAYOUT.inlineGap,
      )}
    >
      {chosen ? (
        <View className="h-8 w-8 items-center justify-center rounded-full bg-primary">
          <Icon name="Check" size={18} color={theme.background} />
        </View>
      ) : split ? (
        <View className="h-8 w-8 items-center justify-center rounded-full bg-muted">
          <Icon name={SPLIT_ICON} size={18} color={theme.primary} />
        </View>
      ) : row.type === 'transfer' && fromAccount && toAccount ? (
        <PairBadge
          from={fromAccount}
          to={toAccount}
          fallback={badgeFallbackFor(row.type)}
          size={32}
        />
      ) : (
        <EntityBadge
          name={row.categoryName ?? row.itemsLine ?? row.accountName ?? '—'}
          icon={asIconName(row.categoryIcon ?? null)}
          color={
            pending === 'draft'
              ? theme.mutedForeground
              : (row.categoryColor ?? null)
          }
          fallback={badgeFallbackFor(row.type)}
          size={32}
        />
      )}

      <View className="flex-1 gap-0.5">
        <Text numberOfLines={1}>
          {row.itemsLine ??
            row.categoryName ??
            row.note ??
            (isNamedByType(row.type)
              ? t(`transactions.type.${row.type}`)
              : '—')}
        </Text>

        <View className="flex-row items-center gap-2">
          {pending ? (
            <View
              className="rounded-md px-1.5 py-0.5"
              style={{ backgroundColor: `${pendingTone}26` }}
            >
              <Text variant="caption" style={{ color: pendingTone }}>
                {t(`transactions.statuses.${pending}`)}
              </Text>
            </View>
          ) : null}

          {split ? (
            <View className="rounded-md bg-secondary px-1.5 py-0.5">
              <Text variant="caption" tone="primary">
                {`${t('transactions.split')} | ${String(row.splitParts ?? 0)}`}
              </Text>
            </View>
          ) : null}

          <Text variant="caption" numberOfLines={1} className="flex-1">
            {row.type === 'transfer' && counterAccountName
              ? `${row.accountName ?? ''} → ${counterAccountName}`
              : split
                ? (row.splitCategories ?? []).join(', ')
                : [row.accountName, row.categoryName]
                    .filter(Boolean)
                    .join(' · ')}
          </Text>
        </View>

        {tagNames.length > 0 ? (
          <Text variant="caption" numberOfLines={1} tone="primary">
            {tagNames.join(' · ')}
          </Text>
        ) : null}
      </View>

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
    </Pressable>
  );
};

export const TransactionListRow = memo(TransactionRowView);
