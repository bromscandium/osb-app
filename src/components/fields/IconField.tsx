import { useMemo, useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, View } from 'react-native';

import { Icon } from '@/components/icons/Icon';
import { readableIconName, type IconName } from '@/components/icons/names';
import { Loader } from '@/components/feedback/Loader';
import { Overlay } from '@/components/overlays/Overlay';
import { SheetFlatList } from '@/components/overlays/SheetScroll';
import { useSquare } from '@/hooks/useSquare';
import { OverlayTitle } from '@/components/overlays/OverlayTitle';
import { SearchInput } from '@/components/choice/SearchInput';
import { FieldLabel } from './FieldLabel';
import { groupedIcons, ungrouped } from '@/components/icons/groups';
import { iconsMatching } from '@/components/icons/keywords';
import { Text } from '@/components/ui/Text';
import { cn } from '@/lib/cn';
import { useTheme } from '@/lib/theme';
import { useDebounced } from '@/hooks/useDebounced';

const ICON_LIST_HEIGHT = 380;
const COLUMNS = 5;
const CELL_GAP = 12;

const iconGroups = (options: readonly IconName[]) => {
  const held = groupedIcons(options);
  const rest = ungrouped(options);

  const all = { id: 'all', labelKey: 'icons.all' as const, icons: options };

  if (rest.length === 0) return [all, ...held];

  const other = held.find((one) => one.id === 'things');

  return [
    all,
    ...(other
      ? held.map((one) =>
          one === other ? { ...one, icons: [...one.icons, ...rest] } : one,
        )
      : [
          ...held,
          { id: 'things', labelKey: 'icons.things' as const, icons: rest },
        ]),
  ];
};

const IconPreview = ({
  value,
  options,
  color,
  label,
}: {
  value: IconName | null;
  options: readonly IconName[];
  color: string;
  label: string;
}) => (
  <>
    <View
      className="h-7 w-7 items-center justify-center rounded-full"
      style={{ backgroundColor: `${color}33` }}
    >
      <Icon name={value ?? options[0] ?? 'Wallet'} size={16} color={color} />
    </View>
    <Text className="flex-1" tone={value ? 'default' : 'muted'}>
      {value ? readableIconName(value) : label}
    </Text>
  </>
);

interface Props {
  label: string;
  searchPlaceholder: string;
  options: readonly IconName[];
  value: IconName | null;
  color: string;
  quiet?: boolean;
  onChange: (icon: IconName) => void;
}

export const IconField = ({
  label,
  quiet = false,
  searchPlaceholder,
  options,
  value,
  color,
  onChange,
}: Props) => {
  const { t } = useTranslation();
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const settled = useDebounced(query);

  const groups = useMemo(() => iconGroups(options), [options]);

  const [group, setGroup] = useState(groups[0]?.id ?? '');
  const [room, setRoom] = useState(0);
  const [drawn, setDrawn] = useState('');
  const square = useSquare();

  const showing = `${String(open)}|${group}|${settled}`;

  useEffect(() => {
    if (!open) return;

    let outer = 0;
    const inner = requestAnimationFrame(() => {
      outer = requestAnimationFrame(() => setDrawn(showing));
    });

    return () => {
      cancelAnimationFrame(inner);
      cancelAnimationFrame(outer);
    };
  }, [open, showing]);

  const cell =
    room > 0 ? (room - CELL_GAP * (COLUMNS - 1)) / COLUMNS : undefined;

  const matching = useMemo(() => {
    if (settled.trim()) return iconsMatching(options, settled);

    const chosen = groups.find((one) => one.id === group) ?? groups[0];

    return chosen?.icons ?? options;
  }, [options, settled, groups, group]);

  return (
    <View className="gap-1">
      <FieldLabel label={label} quiet={quiet} />

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={() => {
          setQuery('');
          setOpen(true);
        }}
        style={{ height: square(52).height }}
        className="flex-row items-center gap-3 rounded-lg border border-input bg-background px-3 active:opacity-70"
      >
        <IconPreview
          value={value}
          options={options}
          color={color}
          label={label}
        />
      </Pressable>

      <Overlay visible={open} onClose={() => setOpen(false)}>
        <OverlayTitle>{label}</OverlayTitle>

        <View className="pb-3">
          <SearchInput
            value={query}
            onChange={setQuery}
            placeholder={searchPlaceholder}
          />
        </View>

        {settled.trim() || groups.length < 2 ? null : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="pb-3"
            contentContainerStyle={{ gap: 8 }}
            keyboardShouldPersistTaps="handled"
          >
            {groups.map((one) => {
              const picked = one.id === group;

              return (
                <Pressable
                  key={one.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: picked }}
                  onPress={() => setGroup(one.id)}
                  className="rounded-full border px-4 py-2 active:opacity-70"
                  style={{
                    borderColor: picked ? theme.primary : theme.border,
                    backgroundColor: picked
                      ? `${theme.primary}1F`
                      : 'transparent',
                  }}
                >
                  <Text variant="label" tone={picked ? 'primary' : 'muted'}>
                    {t(one.labelKey)}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        )}

        <View
          style={{ height: ICON_LIST_HEIGHT }}
          onLayout={(event) => setRoom(event.nativeEvent.layout.width)}
        >
          {cell === undefined ? null : drawn !== showing ? (
            <View className="flex-1 items-center justify-center">
              <Loader />
            </View>
          ) : (
            <SheetFlatList
              data={[...matching]}
              keyExtractor={(name) => name}
              numColumns={COLUMNS}
              columnWrapperStyle={{
                gap: CELL_GAP,
                justifyContent: 'flex-start',
              }}
              contentContainerStyle={{ gap: CELL_GAP }}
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
                    accessibilityLabel={readableIconName(item)}
                    accessibilityState={{ selected: active }}
                    onPress={() => {
                      onChange(item);
                      setOpen(false);
                    }}
                    style={{ width: cell, height: cell }}
                    className={cn(
                      'items-center justify-center rounded-xl border active:opacity-70',
                      active ? 'border-primary bg-secondary' : 'border-border',
                    )}
                  >
                    <Icon name={item} size={26} color={color} />
                  </Pressable>
                );
              }}
            />
          )}
        </View>
      </Overlay>
    </View>
  );
};
