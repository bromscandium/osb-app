import ChevronDown from 'lucide-react-native/icons/chevron-down';
import { useMemo, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { useSquare } from '@/hooks/useSquare';

import { Press } from '@/components/ui/Press';
import {
  OptionList,
  type Option,
  type OptionSection,
} from '@/components/choice/OptionList';
import { Overlay } from '@/components/overlays/Overlay';
import { SheetScrollView } from '@/components/overlays/SheetScroll';
import { OverlayTitle } from '@/components/overlays/OverlayTitle';
import { SearchInput } from '@/components/choice/SearchInput';
import { Text } from '@/components/ui/Text';
import { FieldLabel } from './FieldLabel';
import { useTheme } from '@/lib/theme';

const LIST_SHARE = 0.55;

interface Props<T extends string> {
  label: string;
  quiet?: boolean;
  placeholder: string;
  options: readonly Option<T>[];
  sections?: readonly OptionSection<T>[];
  value: T | null;
  onChange: (value: T) => void;
  error?: string;
  searchPlaceholder?: string;
}

export const PickerField = <T extends string>({
  label,
  quiet = false,
  sections,
  placeholder,
  options,
  value,
  onChange,
  error,
  searchPlaceholder,
}: Props<T>) => {
  const square = useSquare();
  const window = useWindowDimensions();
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
      <FieldLabel label={label} quiet={quiet} />

      <Press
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
      </Press>

      {error ? (
        <Text variant="caption" tone="destructive">
          {error}
        </Text>
      ) : null}

      <Overlay visible={open} onClose={() => setOpen(false)}>
        <OverlayTitle>{label}</OverlayTitle>
        <SheetScrollView
          style={{ flexShrink: 1, maxHeight: window.height * LIST_SHARE }}
          showsVerticalScrollIndicator={false}
        >
          <OptionList
            sections={sections}
            options={matching}
            selected={value ?? ('' as T)}
            onSelect={(next) => {
              onChange(next);
              setOpen(false);
            }}
          />
        </SheetScrollView>

        {searchPlaceholder ? (
          <View className="pt-4">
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
