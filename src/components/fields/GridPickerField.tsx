import ChevronDown from 'lucide-react-native/icons/chevron-down';
import { useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { useSquare } from '@/hooks/useSquare';

import type { Option, OptionSection } from '@/components/choice/OptionList';
import { PickerSheet } from '@/components/choice/PickerSheet';
import { asIconName } from '@/components/icons/names';
import { EntityBadge } from '@/components/rows/EntityBadge';
import { Text } from '@/components/ui/Text';
import type { IconName } from '@/components/icons/names';
import { useTheme } from '@/lib/theme';

interface Props<T extends string> {
  label: string;
  placeholder: string;
  sections: readonly OptionSection<T>[];
  value: T | null;
  onChange: (value: T) => void;
  error?: string;
  searchPlaceholder?: string;
  createLabel?: string;
  fallbackIcon: IconName;
  compact?: boolean;
  bare?: boolean;
  onCreate?: () => void;
}

interface TriggerProps<T extends string> {
  label: string;
  placeholder: string;
  selected: Option<T> | undefined;
  onOpen: () => void;
}

const FieldError = ({ error }: { error?: string }) =>
  error ? (
    <Text variant="caption" tone="destructive">
      {error}
    </Text>
  ) : null;

const CompactError = ({ error }: { error?: string }) =>
  error ? (
    <View className="px-3 pb-2">
      <FieldError error={error} />
    </View>
  ) : null;

const CompactTrigger = <T extends string>({
  label,
  placeholder,
  selected,
  fallbackIcon,
  error,
  onOpen,
  children,
}: TriggerProps<T> & {
  fallbackIcon: IconName;
  error?: string;
  children: ReactNode;
}) => (
  <>
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onOpen}
      className="flex-row items-center gap-3 px-3 py-3 active:opacity-70"
    >
      <EntityBadge
        name={selected?.label ?? label}
        icon={asIconName(selected?.icon ?? null)}
        color={selected?.color ?? null}
        fallback={fallbackIcon}
        size={26}
      />

      <Text
        className="flex-1"
        numberOfLines={1}
        tone={selected ? 'default' : 'muted'}
      >
        {selected?.label ?? placeholder}
      </Text>
    </Pressable>

    <CompactError error={error} />

    {children}
  </>
);

const FieldTrigger = <T extends string>({
  label,
  placeholder,
  selected,
  onOpen,
}: TriggerProps<T>) => {
  const square = useSquare();
  const theme = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onOpen}
      style={{ height: square(52).height }}
      className="flex-row items-center rounded-lg border border-input bg-background px-3 active:opacity-70"
    >
      <Text className="flex-1" tone={selected ? 'default' : 'muted'}>
        {selected?.label ?? placeholder}
      </Text>
      <ChevronDown color={theme.mutedForeground} size={18} />
    </Pressable>
  );
};

export const GridPickerField = <T extends string>({
  label,
  placeholder,
  sections,
  value,
  onChange,
  error,
  searchPlaceholder,
  createLabel,
  fallbackIcon,
  compact = false,
  bare = false,
  onCreate,
}: Props<T>) => {
  const [open, setOpen] = useState(false);

  const selected = sections
    .flatMap((section) => section.data)
    .find((option) => option.value === value);

  const sheet = (
    <PickerSheet
      visible={open}
      label={label}
      sections={sections}
      value={value}
      fallbackIcon={fallbackIcon}
      searchPlaceholder={searchPlaceholder}
      createLabel={createLabel}
      onCreate={onCreate}
      onChange={onChange}
      onClose={() => setOpen(false)}
    />
  );

  if (compact) {
    return (
      <CompactTrigger
        label={label}
        placeholder={placeholder}
        selected={selected}
        fallbackIcon={fallbackIcon}
        error={error}
        onOpen={() => setOpen(true)}
      >
        {sheet}
      </CompactTrigger>
    );
  }

  return (
    <View className="gap-1">
      {bare ? null : <Text variant="label">{label}</Text>}

      <FieldTrigger
        label={label}
        placeholder={placeholder}
        selected={selected}
        onOpen={() => setOpen(true)}
      />

      <FieldError error={error} />

      {sheet}
    </View>
  );
};
