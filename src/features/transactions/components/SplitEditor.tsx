import Trash2 from 'lucide-react-native/icons/trash-2';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import type { OptionSection } from '@/components/choice/OptionList';
import { PickerSheet } from '@/components/choice/PickerSheet';
import { asIconName } from '@/components/icons/names';
import { Icon } from '@/components/icons/Icon';
import { EntityBadge } from '@/components/rows/EntityBadge';
import { Input } from '@/components/ui/Input';
import { Text } from '@/components/ui/Text';
import { balanceTone } from '@/features/accounts/domain/balance-tone';
import { formatMoney, fromMicros, type Micros } from '@/lib/money';
import { useTheme } from '@/lib/theme';
import { remainder, splitTotal, type SplitPart } from '../domain/split';

interface Open {
  key: string;
  field: 'categoryId' | 'accountId';
}

interface Props {
  parts: readonly SplitPart[];
  total: Micros;
  currency: string;
  locale: string;
  categorySections: readonly OptionSection<string>[];
  accountSections: readonly OptionSection<string>[];
  onChange: (parts: SplitPart[]) => void;
  onAdd: () => void;
}

const evenly = (total: Micros, parts: readonly SplitPart[]): SplitPart[] => {
  const each = Math.abs(fromMicros(total)) / Math.max(1, parts.length);

  return parts.map((part) => ({ ...part, amount: each.toFixed(2) }));
};

export const SplitEditor = ({
  parts,
  total,
  currency,
  locale,
  categorySections,
  accountSections,
  onChange,
  onAdd,
}: Props) => {
  const { t } = useTranslation();
  const theme = useTheme();
  const [open, setOpen] = useState<Open | null>(null);

  const running = splitTotal(parts);
  const left = remainder(total, parts);
  const settled = Number(left) === 0;

  const patch = (key: string, changes: Partial<SplitPart>) =>
    onChange(
      parts.map((part) => (part.key === key ? { ...part, ...changes } : part)),
    );

  const optionIn = (
    sections: readonly OptionSection<string>[],
    id: string | null,
  ) =>
    sections.flatMap((section) => section.data).find((one) => one.value === id);

  const editing = open
    ? (parts.find((part) => part.key === open.key) ?? null)
    : null;

  return (
    <View className="bg-muted">
      <View className="flex-row items-center gap-3 py-2 pl-5 pr-3">
        <Text variant="caption" className="flex-1">
          {t('transactions.splitRunning')}
        </Text>

        <Text variant="label" tone={balanceTone(Number(running))}>
          {formatMoney(running, currency, { locale })}
        </Text>
      </View>

      {parts.map((part) => {
        const category = optionIn(categorySections, part.categoryId);
        const account = optionIn(accountSections, part.accountId);

        return (
          <View
            key={part.key}
            className="border-t border-border py-2 pl-5 pr-2"
          >
            <View className="min-h-12 flex-row items-center gap-3">
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t(
                  part.income
                    ? 'transactions.type.income'
                    : 'transactions.type.expense',
                )}
                onPress={() => patch(part.key, { income: !part.income })}
                className="h-7 w-7 items-center justify-center rounded-lg active:opacity-70"
                style={{
                  backgroundColor: `${part.income ? theme.income : theme.expense}22`,
                }}
              >
                <Icon
                  name={part.income ? 'Plus' : 'Minus'}
                  size={14}
                  color={part.income ? theme.income : theme.expense}
                />
              </Pressable>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('transactions.category')}
                onPress={() => setOpen({ key: part.key, field: 'categoryId' })}
                className="flex-1 flex-row items-center gap-3 active:opacity-70"
              >
                <EntityBadge
                  name={category?.label ?? t('transactions.category')}
                  icon={asIconName(category?.icon ?? null)}
                  color={category?.color ?? null}
                  fallback="Shapes"
                  size={26}
                />

                <Text
                  numberOfLines={1}
                  className="flex-1"
                  tone={category ? 'default' : 'muted'}
                >
                  {category?.label ?? t('transactions.selectCategory')}
                </Text>
              </Pressable>

              <View className="w-24">
                <Input
                  value={part.amount}
                  keyboardType="decimal-pad"
                  placeholder="0.00"
                  className="h-11 border-0 bg-transparent px-0 text-right"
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
                  className="h-11 w-9 items-center justify-center rounded-lg active:opacity-70"
                >
                  <Trash2 color={theme.destructive} size={16} />
                </Pressable>
              ) : null}
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('transactions.account')}
              onPress={() => setOpen({ key: part.key, field: 'accountId' })}
              className="min-h-11 flex-row items-center gap-3 pl-10 active:opacity-70"
            >
              <EntityBadge
                name={account?.label ?? t('transactions.account')}
                icon={asIconName(account?.icon ?? null)}
                color={account?.color ?? null}
                fallback="Wallet"
                size={26}
              />

              <Text
                numberOfLines={1}
                className="flex-1"
                tone={account ? 'default' : 'muted'}
              >
                {account?.label ?? t('transactions.selectAccount')}
              </Text>
            </Pressable>
          </View>
        );
      })}

      <View className="min-h-11 flex-row items-center gap-3 border-t border-border py-2 pl-5 pr-3">
        <Pressable
          accessibilityRole="button"
          onPress={onAdd}
          className="flex-1 flex-row items-center gap-3 active:opacity-70"
        >
          <Icon name="Plus" size={16} color={theme.primary} />
          <Text variant="caption" numberOfLines={1} tone="primary">
            {t('transactions.splitAdd')}
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          onPress={() => onChange(evenly(total, parts))}
          className="active:opacity-70"
        >
          <Text variant="caption" numberOfLines={1}>
            {t('transactions.splitEven')}
          </Text>
        </Pressable>
      </View>

      {settled ? null : (
        <View className="flex-row items-center gap-2 border-t border-border py-2 pl-5 pr-3">
          <Text variant="caption" tone="destructive">
            {t('transactions.splitRemaining', {
              amount: formatMoney(left, currency, { locale }),
            })}
          </Text>
        </View>
      )}

      <PickerSheet
        visible={editing !== null}
        label={t(
          open?.field === 'accountId'
            ? 'transactions.account'
            : 'transactions.category',
        )}
        sections={
          open?.field === 'accountId' ? accountSections : categorySections
        }
        value={
          open?.field === 'accountId'
            ? (editing?.accountId ?? null)
            : (editing?.categoryId ?? null)
        }
        fallbackIcon={open?.field === 'accountId' ? 'Wallet' : 'Shapes'}
        searchPlaceholder={t('common.search')}
        onChange={(value) => {
          if (!open) return;
          patch(open.key, { [open.field]: value });
        }}
        onClose={() => setOpen(null)}
      />
    </View>
  );
};
