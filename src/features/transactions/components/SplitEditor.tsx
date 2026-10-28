import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import type { OptionSection } from '@/components/choice/OptionList';
import { PickerSheet } from '@/components/choice/PickerSheet';
import { asIconName } from '@/components/icons/names';
import { Icon } from '@/components/icons/Icon';
import { EntityBadge } from '@/components/rows/EntityBadge';
import { IconButton } from '@/components/ui/IconButton';
import { Input } from '@/components/ui/Input';
import { SignButton } from './SignButton';
import { Text } from '@/components/ui/Text';
import { balanceTone } from '@/features/accounts/domain/balance-tone';
import { formatMoney, fromMicros, type Micros } from '@/lib/money';
import { useSquare } from '@/hooks/useSquare';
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
  even: boolean;
}

const evenly = (total: Micros, parts: readonly SplitPart[]): SplitPart[] => {
  const each = Math.abs(fromMicros(total)) / Math.max(1, parts.length);

  return parts.map((part) => ({ ...part, amount: each.toFixed(2) }));
};

type Option = OptionSection<string>['data'][number];

interface RowProps {
  part: SplitPart;
  category: Option | undefined;
  account: Option | undefined;
  removable: boolean;
  even: boolean;
  onOpen: (field: Open['field']) => void;
  onPatch: (changes: Partial<SplitPart>) => void;
  onRemove: () => void;
}

interface ChoiceProps {
  option: Option | undefined;
  label: string;
  empty: string;
  fallback: 'Shapes' | 'Wallet';
  onPress: () => void;
}

const PartChoice = ({
  option,
  label,
  empty,
  fallback,
  onPress,
}: ChoiceProps) => (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel={label}
    onPress={onPress}
    className="flex-1 flex-row items-center gap-3 active:opacity-70"
  >
    <EntityBadge
      name={option?.label ?? label}
      icon={asIconName(option?.icon ?? null)}
      color={option?.color ?? null}
      fallback={fallback}
      size={26}
    />

    <Text
      numberOfLines={1}
      className="flex-1"
      tone={option ? 'default' : 'muted'}
    >
      {option?.label ?? empty}
    </Text>
  </Pressable>
);

const SplitPartRow = ({
  part,
  category,
  account,
  removable,
  even,
  onOpen,
  onPatch,
  onRemove,
}: RowProps) => {
  const { t } = useTranslation();
  const theme = useTheme();
  const square = useSquare();

  return (
    <View className="border-t border-border py-2 pl-5 pr-2">
      <View className="min-h-12 flex-row items-center gap-3">
        <PartChoice
          option={category}
          label={t('transactions.category')}
          empty={t('transactions.selectCategory')}
          fallback="Shapes"
          onPress={() => onOpen('categoryId')}
        />

        {removable ? (
          <IconButton
            icon="Trash2"
            label={t('common.delete')}
            tone={theme.destructive}
            size={16}
            side={36}
            onPress={onRemove}
          />
        ) : null}
      </View>

      <View className="min-h-11 flex-row items-center gap-3">
        <PartChoice
          option={account}
          label={t('transactions.account')}
          empty={t('transactions.selectAccount')}
          fallback="Wallet"
          onPress={() => onOpen('accountId')}
        />

        <View
          className="flex-row items-center gap-1 rounded-lg border border-input bg-background pl-1 pr-2"
          style={{ height: square(40).height }}
        >
          <SignButton
            income={part.income}
            onPress={() => onPatch({ income: !part.income })}
          />

          <Input
            value={part.amount}
            style={{ minWidth: 48, height: square(38).height }}
            keyboardType="decimal-pad"
            placeholder="0.00"
            editable={!even}
            className="border-0 bg-transparent px-0 text-right"
            onChangeText={(value) => onPatch({ amount: value })}
          />
        </View>
      </View>
    </View>
  );
};

const optionIn = (
  sections: readonly OptionSection<string>[],
  id: string | null,
) =>
  sections.flatMap((section) => section.data).find((one) => one.value === id);

const pickerFor = (
  open: Open | null,
  editing: SplitPart | null,
  categorySections: readonly OptionSection<string>[],
  accountSections: readonly OptionSection<string>[],
) =>
  open?.field === 'accountId'
    ? {
        label: 'transactions.account' as const,
        sections: accountSections,
        value: editing?.accountId ?? null,
        fallbackIcon: 'Wallet' as const,
      }
    : {
        label: 'transactions.category' as const,
        sections: categorySections,
        value: editing?.categoryId ?? null,
        fallbackIcon: 'Shapes' as const,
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
  even,
}: Props) => {
  const { t } = useTranslation();
  const theme = useTheme();
  const [open, setOpen] = useState<Open | null>(null);

  useEffect(() => {
    if (!even) return;

    const shared = evenly(total, parts);
    const changed = shared.some(
      (part, at) => part.amount !== parts[at]?.amount,
    );

    if (changed) onChange(shared);
  }, [even, total, parts, onChange]);

  const running = splitTotal(parts);
  const left = remainder(total, parts);
  const settled = Number(left) === 0;

  const patch = (key: string, changes: Partial<SplitPart>) =>
    onChange(
      parts.map((part) => (part.key === key ? { ...part, ...changes } : part)),
    );

  const editing = open
    ? (parts.find((part) => part.key === open.key) ?? null)
    : null;

  const picker = pickerFor(open, editing, categorySections, accountSections);

  return (
    <View>
      <View className="gap-1 py-3 pl-5 pr-3">
        <View className="flex-row items-center gap-3">
          <Text variant="label" className="flex-1">
            {t('transactions.splitRunning')}
          </Text>

          <Text
            variant="label"
            tone={settled ? balanceTone(Number(running)) : 'destructive'}
          >
            {formatMoney(running, currency, { locale })}
          </Text>
        </View>
      </View>

      {parts.map((part) => (
        <SplitPartRow
          key={part.key}
          part={part}
          category={optionIn(categorySections, part.categoryId)}
          account={optionIn(accountSections, part.accountId)}
          removable={parts.length > 1}
          even={even}
          onOpen={(field) => setOpen({ key: part.key, field })}
          onPatch={(changes) => patch(part.key, changes)}
          onRemove={() =>
            onChange(parts.filter((other) => other.key !== part.key))
          }
        />
      ))}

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
      </View>

      <PickerSheet
        visible={editing !== null}
        label={t(picker.label)}
        sections={picker.sections}
        value={picker.value}
        fallbackIcon={picker.fallbackIcon}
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
