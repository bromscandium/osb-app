import { Pressable, View } from 'react-native';

import { Text } from '@/components/ui/text';
import {
  signedAmountTone,
  type TransactionRow,
} from '@/features/transactions/grouping';
import { formatMoney, microsFromRaw } from '@/lib/money';

interface Props {
  row: TransactionRow;
  locale: string;
  onPress: () => void;
}

export const CustomTransactionRow = ({ row, locale, onPress }: Props) => (
  <Pressable
    accessibilityRole="button"
    onPress={onPress}
    className="flex-row items-center gap-3 border-b border-border py-3 active:opacity-70"
  >
    <View className="flex-1 gap-0.5">
      <Text numberOfLines={1}>
        {row.payeeName ?? row.categoryName ?? row.note ?? '—'}
      </Text>
      <Text variant="caption" numberOfLines={1}>
        {[row.accountName, row.categoryName].filter(Boolean).join(' · ')}
      </Text>
    </View>

    <Text tone={signedAmountTone(row.type)}>
      {formatMoney(microsFromRaw(row.amount), row.currency, { locale })}
    </Text>
  </Pressable>
);
