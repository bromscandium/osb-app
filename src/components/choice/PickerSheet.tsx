import { useMemo, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';

import { Press } from '@/components/ui/Press';
import type { OptionSection } from '@/components/choice/OptionList';
import { asIconName, type IconName } from '@/components/icons/names';
import { EntityBadge } from '@/components/rows/EntityBadge';
import { Icon } from '@/components/icons/Icon';
import { ShadedRow } from '@/components/layout/EdgeShade';
import { Overlay } from '@/components/overlays/Overlay';
import { SheetScrollView } from '@/components/overlays/SheetScroll';
import { OverlayTitle } from '@/components/overlays/OverlayTitle';
import { SearchInput } from '@/components/choice/SearchInput';
import { Text } from '@/components/ui/Text';
import { Stack } from '@/components/layout/Stack';
import { useTheme } from '@/lib/theme';
import { logRow } from '@/lib/log/ui';

const LIST_SHARE = 0.55;

interface Props<T extends string> {
  visible: boolean;
  label: string;
  sections: readonly OptionSection<T>[];
  value: T | null;
  fallbackIcon: IconName;
  searchPlaceholder?: string;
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
  onChange,
  onClose,
}: Props<T>) => {
  const theme = useTheme();
  const window = useWindowDimensions();
  const cell = window.width / 4.5;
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

      <SheetScrollView
        style={{ flexShrink: 1, maxHeight: window.height * LIST_SHARE }}
        showsVerticalScrollIndicator={false}
      >
        <View className="gap-6 pb-8">
          {matching.map((section) => (
            <Stack key={section.key} gap="inline">
              <View className="flex-row items-center gap-2">
                {asIconName(section.icon ?? null) ? (
                  <Icon
                    name={asIconName(section.icon ?? null) ?? fallbackIcon}
                    size={16}
                    color={theme.mutedForeground}
                  />
                ) : null}
                <Text variant="label" tone="muted">
                  {section.title}
                </Text>
              </View>

              <ShadedRow className="-mx-4 py-3" inset={16}>
                {section.data.map((option, at) => (
                  <Press
                    key={option.value}
                    accessibilityRole="button"
                    accessibilityLabel={option.label}
                    accessibilityState={{ selected: option.value === value }}
                    onPress={() => {
                      logRow('picker', at);
                      onChange(option.value);
                      close();
                    }}
                    className="items-center gap-1 rounded-lg px-1 py-2 active:opacity-70"
                    style={{
                      width: cell,
                      backgroundColor:
                        option.value === value ? theme.muted : undefined,
                    }}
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
                        icon={option.icon ?? null}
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
                      {option.label.trim()}
                    </Text>
                  </Press>
                ))}
              </ShadedRow>
            </Stack>
          ))}
        </View>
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
  );
};
