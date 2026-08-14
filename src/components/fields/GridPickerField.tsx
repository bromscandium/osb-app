import { ChevronDown, Plus } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import type { OptionSection } from '@/components/choice/OptionList';
import { asIconName } from '@/components/icons/names';
import { EntityBadge } from '@/components/rows/EntityBadge';
import { Overlay } from '@/components/overlays/Overlay';
import { OverlayTitle } from '@/components/overlays/OverlayTitle';
import { Input } from '@/components/ui/Input';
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
  onCreate?: () => void;
}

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
  onCreate,
}: Props<T>) => {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const matching = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return sections;

    return sections
      .map((section) => ({
        ...section,
        data: section.data.filter((option) =>
          `${option.label} ${option.hint ?? ''}`.toLowerCase().includes(needle),
        ),
      }))
      .filter((section) => section.data.length > 0);
  }, [sections, query]);

  const selected = sections
    .flatMap((section) => section.data)
    .find((option) => option.value === value);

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
        className="h-11 flex-row items-center rounded-lg border border-input bg-background px-3 active:opacity-70"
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
          {matching.map((section) => (
            <View key={section.key} className="pb-3">
              <View className="flex-row items-center gap-2 pb-2">
                <Text variant="caption" className="flex-1">
                  {section.title}
                </Text>
              </View>

              <View className="flex-row flex-wrap">
                {section.data.map((option) => (
                  <Pressable
                    key={option.value}
                    accessibilityRole="button"
                    accessibilityLabel={option.label}
                    accessibilityState={{ selected: option.value === value }}
                    onPress={() => {
                      onChange(option.value);
                      setOpen(false);
                    }}
                    className="w-1/4 items-center gap-1 rounded-lg px-1 py-2 active:opacity-70"
                    style={
                      option.value === value
                        ? { backgroundColor: theme.muted }
                        : undefined
                    }
                  >
                    <EntityBadge
                      name={option.label}
                      icon={asIconName(option.icon ?? null)}
                      color={option.color ?? null}
                      fallback={fallbackIcon}
                    />
                    <Text
                      variant="caption"
                      numberOfLines={2}
                      className="text-center"
                    >
                      {option.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          ))}
        </ScrollView>

        {searchPlaceholder ? (
          <View className="border-t border-border pt-2">
            <Input
              value={query}
              onChangeText={setQuery}
              placeholder={searchPlaceholder}
              autoCorrect={false}
            />
          </View>
        ) : null}
      </Overlay>
    </View>
  );
};
