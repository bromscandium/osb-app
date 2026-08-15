import { Trash2 } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { asIconName } from '@/components/icons/names';
import { Icon } from '@/components/icons/Icon';
import { EntityBadge } from '@/components/rows/EntityBadge';
import { Input } from '@/components/ui/Input';
import { Text } from '@/components/ui/Text';
import type { Option } from '@/components/choice/OptionList';
import { formatMoney, fromMicros, type Micros } from '@/lib/money';
import { useTheme } from '@/lib/theme';
import { remainder, type SplitPart } from '../domain/split';

interface Props {
  parts: readonly SplitPart[];
  total: Micros;
  currency: string;
  locale: string;
  categoryOptions: readonly Option<string>[];
  onChange: (parts: SplitPart[]) => void;
  onAdd: () => void;
}

const evenly = (total: Micros, parts: readonly SplitPart[]): SplitPart[] => {
  const each = fromMicros(total) / Math.max(1, parts.length);

  return parts.map((part) => ({ ...part, amount: each.toFixed(2) }));
};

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

  const named = (id: string | null) =>
    categoryOptions.find((option) => option.value === id);

  return (
    <View className="bg-muted">
      {parts.map((part) => {
        const chosen = named(part.categoryId);

        return (
          <View
            key={part.key}
            className="flex-row items-center gap-3 border-t border-border py-2 pl-6 pr-3"
          >
            <EntityBadge
              name={chosen?.label ?? t('transactions.category')}
              icon={asIconName(chosen?.icon ?? null)}
              color={chosen?.color ?? null}
              fallback="Shapes"
              size={22}
            />

            <Text
              variant="caption"
              numberOfLines={1}
              className="flex-1"
              tone={chosen ? 'default' : 'muted'}
            >
              {chosen?.label ?? t('transactions.selectCategory')}
            </Text>

            <View className="w-24">
              <Input
                value={part.amount}
                keyboardType="decimal-pad"
                placeholder="0.00"
                className="h-9 border-0 bg-transparent px-0 text-right"
                onChangeText={(value) => patch(part.key, { amount: value })}
              />
            </View>

            {parts.length > 1 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('common.delete')}
                onPress={() =>
                  onChange(parts.filter((other) => other.key !== part.key))
                }
                className="h-8 w-8 items-center justify-center rounded-lg active:opacity-70"
              >
                <Trash2 color={theme.destructive} size={16} />
              </Pressable>
            ) : null}
          </View>
        );
      })}

      <View className="flex-row items-center gap-3 border-t border-border py-2 pl-6 pr-3">
        <Pressable
          accessibilityRole="button"
          onPress={onAdd}
          className="flex-1 flex-row items-center gap-3 active:opacity-70"
        >
          <Icon name="Plus" size={16} color={theme.primary} />
          <Text variant="caption" tone="primary">
            {t('transactions.splitAdd')}
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          onPress={() => onChange(evenly(total, parts))}
          className="active:opacity-70"
        >
          <Text variant="caption">{t('transactions.splitEven')}</Text>
        </Pressable>
      </View>

      <View className="flex-row items-center gap-2 border-t border-border py-2 pl-6 pr-3">
        <Text variant="caption" tone={settled ? 'income' : 'destructive'}>
          {settled
            ? t('transactions.splitBalanced')
            : t('transactions.splitRemaining', {
                amount: formatMoney(left, currency, { locale }),
              })}
        </Text>
      </View>
    </View>
  );
};
