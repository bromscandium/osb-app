import Plus from 'lucide-react-native/icons/plus';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import type { OptionSection } from '@/components/choice/OptionList';
import { asIconName, type IconName } from '@/components/icons/names';
import { EntityBadge } from '@/components/rows/EntityBadge';
import { Icon } from '@/components/icons/Icon';
import { Overlay } from '@/components/overlays/Overlay';
import { OverlayTitle } from '@/components/overlays/OverlayTitle';
import { SearchInput } from '@/components/choice/SearchInput';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/lib/theme';

interface Props<T extends string> {
  visible: boolean;
  label: string;
  sections: readonly OptionSection<T>[];
  value: T | null;
  fallbackIcon: IconName;
  searchPlaceholder?: string;
  createLabel?: string;
  onCreate?: () => void;
  onChange: (value: T) => void;
  onClose: () => void;
}

export const PickerSheet = <T extends string>({
  visible,
  label,
  sections,
  value,
  fallbackIcon,
  searchPlaceholder,
  createLabel,
  onCreate,
  onChange,
  onClose,
}: Props<T>) => {
  const theme = useTheme();
  const [query, setQuery] = useState('');

  const close = () => {
    setQuery('');
    onClose();
  };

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

  return (
    <Overlay visible={visible} onClose={close}>
      <OverlayTitle>{label}</OverlayTitle>

      {onCreate && createLabel ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            close();
            onCreate();
          }}
          className="mb-2 flex-row items-center gap-3 rounded-lg border border-border px-3 py-3 active:opacity-70"
        >
          <Plus color={theme.primary} size={18} />
          <Text className="text-primary">{createLabel}</Text>
        </Pressable>
      ) : null}

      <ScrollView
        style={{ flexShrink: 1 }}
        showsVerticalScrollIndicator={false}
      >
        {matching.map((section) => (
          <View key={section.key} className="pb-3">
            <View className="flex-row items-center gap-2 pb-2">
              <Text variant="label" className="flex-1 text-center">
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
                    close();
                  }}
                  className="w-1/3 items-center gap-1 rounded-lg px-1 py-2 active:opacity-70"
                  style={
                    option.value === value
                      ? { backgroundColor: theme.muted }
                      : undefined
                  }
                >
                  {option.tint ? (
                    <View
                      className="h-9 w-9 items-center justify-center rounded-full"
                      style={{ backgroundColor: `${option.tint}26` }}
                    >
                      <Icon
                        name={asIconName(option.icon ?? null) ?? fallbackIcon}
                        size={18}
                        color={option.tint}
                      />
                    </View>
                  ) : (
                    <EntityBadge
                      name={option.label}
                      icon={asIconName(option.icon ?? null)}
                      color={option.color ?? null}
                      fallback={fallbackIcon}
                    />
                  )}
                  <Text
                    variant="caption"
                    tone="default"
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
        <View className="pt-2">
          <SearchInput
            value={query}
            onChange={setQuery}
            placeholder={searchPlaceholder}
          />
        </View>
      ) : null}
    </Overlay>
  );
};
