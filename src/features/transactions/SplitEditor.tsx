import { Trash2 } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { CustomField } from '@/components/customs/CustomField';
import { CustomPickerField } from '@/components/customs/CustomPickerField';
import type { Option } from '@/components/customs/CustomOptionList';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { formatMoney, type Micros } from '@/lib/money';
import { LAYOUT } from '@/lib/spacing';
import { useTheme } from '@/lib/theme';
import { remainder, type SplitPart } from './split';

interface Props {
  parts: readonly SplitPart[];
  total: Micros;
  currency: string;
  locale: string;
  categoryOptions: readonly Option<string>[];
  onChange: (parts: SplitPart[]) => void;
  onAdd: () => void;
}

export const SplitEditor = ({
  parts,
  total,
  currency,
  locale,
  categoryOptions,
  onChange,
  onAdd,
}: Props) => {
  const { t } = useTranslation();
  const theme = useTheme();

  const left = remainder(total, parts);
  const settled = Number(left) === 0;

  const patch = (key: string, changes: Partial<SplitPart>) =>
    onChange(
      parts.map((part) => (part.key === key ? { ...part, ...changes } : part)),
    );

  return (
    <View className={LAYOUT.fieldGap}>
      {parts.map((part, index) => (
        <View key={part.key} className={LAYOUT.fieldGap}>
          <View className="flex-row items-center justify-between">
            <Text variant="label" tone="muted">
              {t('transactions.splitPart', { index: index + 1 })}
            </Text>

            {parts.length > 1 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('common.delete')}
                onPress={() =>
                  onChange(parts.filter((other) => other.key !== part.key))
                }
                className="h-9 w-9 items-center justify-center rounded-lg active:opacity-70"
              >
                <Trash2 color={theme.destructive} size={18} />
              </Pressable>
            ) : null}
          </View>

          <CustomPickerField
            label={t('transactions.category')}
            placeholder={t('transactions.selectCategory')}
            searchPlaceholder={t('common.search')}
            options={categoryOptions}
            value={part.categoryId}
            onChange={(value) => patch(part.key, { categoryId: value })}
          />

          <CustomField
            label={t('transactions.amount')}
            value={part.amount}
            keyboardType="decimal-pad"
            onChangeText={(value) => patch(part.key, { amount: value })}
          />

          <CustomField
            label={t('transactions.note')}
            value={part.note}
            onChangeText={(value) => patch(part.key, { note: value })}
          />
        </View>
      ))}

      <Button
        variant="outline"
        label={t('transactions.splitAdd')}
        onPress={onAdd}
      />

      <Text variant="caption" tone={settled ? 'income' : 'destructive'}>
        {settled
          ? t('transactions.splitBalanced')
          : t('transactions.splitRemaining', {
              amount: formatMoney(left, currency, { locale }),
            })}
      </Text>
    </View>
  );
};
