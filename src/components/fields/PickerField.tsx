import ChevronDown from 'lucide-react-native/icons/chevron-down';
import Plus from 'lucide-react-native/icons/plus';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSquare } from '@/hooks/useSquare';

import {
  OptionList,
  type Option,
  type OptionSection,
} from '@/components/choice/OptionList';
import { Overlay } from '@/components/overlays/Overlay';
import { OverlayTitle } from '@/components/overlays/OverlayTitle';
import { SearchInput } from '@/components/choice/SearchInput';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/lib/theme';

interface Props<T extends string> {
  label: string;
  placeholder: string;
  options: readonly Option<T>[];
  sections?: readonly OptionSection<T>[];
  value: T | null;
  onChange: (value: T) => void;
  error?: string;
  searchPlaceholder?: string;
  createLabel?: string;
  onCreate?: () => void;
}

export const PickerField = <T extends string>({
  label,
  sections,
  placeholder,
  options,
  value,
  onChange,
  error,
  searchPlaceholder,
  createLabel,
  onCreate,
}: Props<T>) => {
  const square = useSquare();
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const matching = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return options;

    return options.filter((option) =>
      `${option.label} ${option.hint ?? ''}`.toLowerCase().includes(needle),
    );
  }, [options, query]);
  const selected = options.find((option) => option.value === value);

  return (
    <View className="gap-1">
      <Text variant="label">{label}</Text>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={() => {
          setQuery('');
          setOpen(true);
        }}
        style={{ height: square(52).height }}
        className="flex-row items-center rounded-lg border border-input bg-background px-3 active:opacity-70"
      >
        <Text className="flex-1" tone={selected ? 'default' : 'muted'}>
          {selected?.label ?? placeholder}
        </Text>
        <ChevronDown color={theme.mutedForeground} size={18} />
      </Pressable>

      {error ? (
        <Text variant="caption" tone="destructive">
          {error}
        </Text>
      ) : null}

      <Overlay visible={open} onClose={() => setOpen(false)}>
        <OverlayTitle>{label}</OverlayTitle>
        {onCreate && createLabel ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setOpen(false);
              onCreate();
            }}
            className="mb-2 flex-row items-center gap-3 rounded-lg border border-border px-3 py-3 active:opacity-70"
          >
            <Plus color={theme.primary} size={18} />
            <Text className="text-primary">{createLabel}</Text>
          </Pressable>
        ) : null}

        <ScrollView showsVerticalScrollIndicator={false}>
          <OptionList
            sections={sections}
            options={matching}
            selected={value ?? ('' as T)}
            onSelect={(next) => {
              onChange(next);
              setOpen(false);
            }}
          />
        </ScrollView>

        {searchPlaceholder ? (
          <View className="pt-2">
            <SearchInput
              value={query}
              onChange={setQuery}
              placeholder={searchPlaceholder}
            />
          </View>
        ) : null}
      </Overlay>
    </View>
  );
};
