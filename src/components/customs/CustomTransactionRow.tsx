import { memo } from 'react';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/ui/text';
import {
  signedAmountTone,
  type TransactionRow,
} from '@/features/transactions/grouping';
import { formatMoney, microsFromRaw } from '@/lib/money';
import { LAYOUT } from '@/lib/spacing';

interface Props {
  row: TransactionRow;
  locale: string;
  counterAccountName?: string | null;
  tagNames?: readonly string[];
  onPress: () => void;
}

const TransactionRowView = ({
  row,
  locale,
  counterAccountName,
  tagNames = [],
  onPress,
}: Props) => (
  <Pressable
    accessibilityRole="button"
    onPress={onPress}
    className={`flex-row items-center border-b border-border py-3 active:opacity-70 ${LAYOUT.inlineGap}`}
  >
    <View className="flex-1 gap-0.5">
      <Text numberOfLines={1}>
        {row.payeeName ?? row.categoryName ?? row.note ?? '—'}
      </Text>

      <Text variant="caption" numberOfLines={1}>
        {row.type === 'transfer' && counterAccountName
          ? `${row.accountName ?? ''} → ${counterAccountName}`
          : [row.accountName, row.categoryName].filter(Boolean).join(' · ')}
      </Text>

      {tagNames.length > 0 ? (
        <Text variant="caption" numberOfLines={1} tone="primary">
          {tagNames.join(' · ')}
        </Text>
      ) : null}
    </View>

    <Text tone={signedAmountTone(row.type)}>
      {formatMoney(microsFromRaw(row.amount), row.currency, { locale })}
    </Text>
  </Pressable>
);

export const CustomTransactionRow = memo(TransactionRowView);
