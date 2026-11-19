import { useMemo, useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Image } from 'expo-image';
import { View } from 'react-native';
import type { PhoneApp } from '@modules/osb-notices';

import { Press } from '@/components/ui/Press';
import { TabStrip } from '@/components/choice/TabStrip';
import { IconButton } from '@/components/ui/IconButton';
import {
  isPhoneIcon,
  phoneIconReady,
  phoneIconUri,
  phoneIconValue,
} from '@/lib/phone-icons';
import { usePhoneApps } from '@/hooks/usePhoneApps';

import { Icon } from '@/components/icons/Icon';
import {
  asIconName,
  readableIconName,
  type IconName,
} from '@/components/icons/names';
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
const PHONE = 'phone';
const FIELD_SIDE = 52;
const PREVIEW = { width: 28, height: 28, borderRadius: 14 } as const;

const withPhone = <T extends { id: string }>(
  groups: readonly (
    T | { id: string; labelKey: 'icons.phone'; icons: readonly IconName[] }
  )[],
  phone: boolean,
) => {
  if (!phone) return groups;

  return [
    ...groups,
    { id: PHONE, labelKey: 'icons.phone' as const, icons: [] },
  ];
};

const cellFor = (room: number): number | undefined =>
  room > 0 ? (room - CELL_GAP * (COLUMNS - 1)) / COLUMNS : undefined;

const iconsShown = ({
  options,
  settled,
  groups,
  group,
}: {
  options: readonly IconName[];
  settled: string;
  groups: readonly { id: string; icons: readonly IconName[] }[];
  group: string;
}): readonly IconName[] => {
  if (settled.trim() && group !== PHONE) return iconsMatching(options, settled);

  const chosen = groups.find((one) => one.id === group) ?? groups[0];

  return chosen?.icons ?? options;
};

const SearchRow = ({
  query,
  placeholder,
  rescanLabel,
  tone,
  rescan,
  onChange,
}: {
  query: string;
  placeholder: string;
  rescanLabel: string;
  tone: string;
  rescan: { busy: boolean; rescan: () => void } | null;
  onChange: (value: string) => void;
}) => (
  <View className="flex-row items-center gap-2 pb-3">
    <View className="flex-1">
      <SearchInput
        value={query}
        onChange={onChange}
        placeholder={placeholder}
      />
    </View>
    {rescan ? (
      <IconButton
        icon="RefreshCw"
        side={FIELD_SIDE}
        label={rescanLabel}
        tone={tone}
        disabled={rescan.busy}
        onPress={rescan.rescan}
      />
    ) : null}
  </View>
);

const appsMatching = (
  apps: readonly PhoneApp[],
  query: string,
): readonly PhoneApp[] => {
  const needle = query.trim().toLowerCase();

  return needle
    ? apps.filter((app) => app.label.toLowerCase().includes(needle))
    : apps;
};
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

const previewName = (value: string | null, label: string): string => {
  if (!value) return label;
  if (isPhoneIcon(value)) return value.slice(value.indexOf(':') + 1);

  return readableIconName(asIconName(value) ?? 'Wallet');
};

const IconPreview = ({
  value,
  options,
  color,
  label,
}: {
  value: string | null;
  options: readonly IconName[];
  color: string;
  label: string;
}) => (
  <>
    {phoneIconReady(value) ? (
      <Image
        source={{ uri: phoneIconUri(value ?? '') }}
        style={[PREVIEW, { borderWidth: 2, borderColor: color }]}
        accessibilityIgnoresInvertColors
      />
    ) : (
      <View
        className="h-7 w-7 items-center justify-center rounded-full"
        style={{ backgroundColor: `${color}33` }}
      >
        <Icon
          name={asIconName(value) ?? options[0] ?? 'Wallet'}
          size={16}
          color={color}
        />
      </View>
    )}
    <Text
      className="flex-1"
      numberOfLines={1}
      tone={value ? 'default' : 'muted'}
    >
      {previewName(value, label)}
    </Text>
  </>
);

const PhoneGrid = ({
  apps,
  cell,
  value,
  onPick,
}: {
  apps: readonly PhoneApp[];
  cell: number;
  value: string | null;
  onPick: (value: string) => void;
}) => (
  <SheetFlatList
    data={[...apps]}
    keyExtractor={(app) => app.packageName}
    numColumns={COLUMNS}
    columnWrapperStyle={{ gap: CELL_GAP, justifyContent: 'flex-start' }}
    contentContainerStyle={{ gap: CELL_GAP }}
    showsVerticalScrollIndicator={false}
    keyboardShouldPersistTaps="handled"
    renderItem={({ item }) => {
      const picked = phoneIconValue(item.packageName);
      const active = picked === value;

      return (
        <Press
          accessibilityRole="button"
          accessibilityLabel={item.label}
          accessibilityState={{ selected: active }}
          onPress={() => onPick(picked)}
          style={{ width: cell, height: cell }}
          className={cn(
            'items-center justify-center rounded-xl border active:opacity-70',
            active ? 'border-primary bg-secondary' : 'border-border',
          )}
        >
          <Image
            source={{ uri: phoneIconUri(picked) }}
            style={{ width: cell * 0.6, height: cell * 0.6, borderRadius: 8 }}
            accessibilityIgnoresInvertColors
          />
        </Press>
      );
    }}
  />
);

interface Props {
  label: string;
  searchPlaceholder: string;
  options: readonly IconName[];
  value: string | null;
  color: string;
  quiet?: boolean;
  phone?: boolean;
  onChange: (icon: string) => void;
}

export const IconField = ({
  label,
  quiet = false,
  phone = false,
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

  const groups = useMemo(
    () => withPhone(iconGroups(options), phone),
    [options, phone],
  );
  const apps = usePhoneApps(open && phone);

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

  const cell = cellFor(room);

  const onPhone = group === PHONE;

  const matching = useMemo(
    () => iconsShown({ options, settled, groups, group }),
    [options, settled, groups, group],
  );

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
        className="flex-row items-center gap-3 rounded-lg border border-input bg-background px-3 active:opacity-70"
      >
        <IconPreview
          value={value}
          options={options}
          color={color}
          label={label}
        />
      </Press>

      <Overlay visible={open} onClose={() => setOpen(false)}>
        <OverlayTitle>{label}</OverlayTitle>

        <SearchRow
          query={query}
          placeholder={searchPlaceholder}
          rescanLabel={t('icons.rescan')}
          tone={theme.primary}
          rescan={onPhone ? apps : null}
          onChange={setQuery}
        />

        <View className="-mx-4 pb-3">
          <TabStrip
            tabs={groups.map((one) => ({
              value: one.id,
              label: t(one.labelKey),
            }))}
            value={group}
            onChange={setGroup}
          />
        </View>

        <View
          style={{ height: ICON_LIST_HEIGHT }}
          onLayout={(event) => setRoom(event.nativeEvent.layout.width)}
        >
          {cell === undefined ? null : onPhone ? (
            <PhoneGrid
              apps={appsMatching(apps.list, settled)}
              cell={cell}
              value={value}
              onPick={(picked) => {
                onChange(picked);
                setOpen(false);
              }}
            />
          ) : drawn !== showing ? (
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
                  <Press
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
                  </Press>
                );
              }}
            />
          )}
        </View>
      </Overlay>
    </View>
  );
};
