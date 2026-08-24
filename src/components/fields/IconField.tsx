import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, View } from 'react-native';

import { Icon } from '@/components/icons/Icon';
import type { IconName } from '@/components/icons/names';
import { Overlay } from '@/components/overlays/Overlay';
import { OverlayTitle } from '@/components/overlays/OverlayTitle';
import { SearchInput } from '@/components/choice/SearchInput';
import { Segmented } from '@/components/choice/Segmented';
import { groupedIcons, ungrouped } from '@/components/icons/groups';
import { iconsMatching } from '@/components/icons/keywords';
import { Text } from '@/components/ui/Text';
import { cn } from '@/lib/cn';

const ICON_LIST_HEIGHT = 380;
const COLUMNS = 5;

interface Props {
  label: string;
  searchPlaceholder: string;
  options: readonly IconName[];
  value: IconName | null;
  color: string;
  onChange: (icon: IconName) => void;
}

export const IconField = ({
  label,
  searchPlaceholder,
  options,
  value,
  color,
  onChange,
}: Props) => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const groups = useMemo(() => {
    const held = groupedIcons(options);
    const rest = ungrouped(options);

    return rest.length > 0
      ? [
          ...held,
          { id: 'rest', labelKey: 'icons.things' as const, icons: rest },
        ]
      : held;
  }, [options]);

  const [group, setGroup] = useState(groups[0]?.id ?? '');

  const matching = useMemo(() => {
    if (query.trim()) return iconsMatching(options, query);

    const chosen = groups.find((one) => one.id === group) ?? groups[0];

    return chosen?.icons ?? options;
  }, [options, query, groups, group]);

  const readable = (name: string) =>
    name.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/^currency-/, '');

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
        className="h-11 flex-row items-center gap-3 rounded-lg border border-input bg-background px-3 active:opacity-70"
      >
        <View
          className="h-7 w-7 items-center justify-center rounded-full"
          style={{ backgroundColor: `${color}33` }}
        >
          <Icon
            name={value ?? options[0] ?? 'Wallet'}
            size={16}
            color={color}
          />
        </View>
        <Text className="flex-1" tone={value ? 'default' : 'muted'}>
          {value ? readable(value) : label}
        </Text>
      </Pressable>

      <Overlay visible={open} anchor="bottom" onClose={() => setOpen(false)}>
        <OverlayTitle>{label}</OverlayTitle>

        <View className="pb-3">
          <SearchInput
            value={query}
            onChange={setQuery}
            placeholder={searchPlaceholder}
          />
        </View>

        {query.trim() || groups.length < 2 ? null : (
          <View className="pb-3">
            <Segmented
              value={group}
              onChange={setGroup}
              options={groups.map((one) => ({
                value: one.id,
                label: t(one.labelKey),
              }))}
            />
          </View>
        )}

        <FlatList
          data={[...matching]}
          keyExtractor={(name) => name}
          numColumns={COLUMNS}
          style={{ maxHeight: ICON_LIST_HEIGHT }}
          columnWrapperStyle={{ gap: 12, justifyContent: 'flex-start' }}
          contentContainerStyle={{ gap: 12 }}
          initialNumToRender={30}
          maxToRenderPerBatch={30}
          windowSize={5}
          removeClippedSubviews
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => {
            const active = item === value;

            return (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={item}
                accessibilityState={{ selected: active }}
                onPress={() => {
                  onChange(item);
                  setOpen(false);
                }}
                className={cn(
                  'h-14 w-14 items-center justify-center rounded-xl border active:opacity-70',
                  active ? 'border-primary bg-secondary' : 'border-border',
                )}
              >
                <Icon name={item} size={24} color={color} />
              </Pressable>
            );
          }}
        />
      </Overlay>
    </View>
  );
};
