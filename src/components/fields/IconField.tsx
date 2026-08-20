import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { Icon } from '@/components/icons/Icon';
import { ScrollArea } from '@/components/layout/ScrollArea';
import type { IconName } from '@/components/icons/names';
import { Overlay } from '@/components/overlays/Overlay';
import { OverlayTitle } from '@/components/overlays/OverlayTitle';
import { SearchInput } from '@/components/choice/SearchInput';
import { Segmented } from '@/components/choice/Segmented';
import { groupedIcons, ungrouped } from '@/components/icons/groups';
import { Text } from '@/components/ui/Text';
import { cn } from '@/lib/cn';

const ICON_LIST_HEIGHT = 380;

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
    const needle = query.trim().toLowerCase();

    if (needle)
      return options.filter((name) => name.toLowerCase().includes(needle));

    const chosen = groups.find((one) => one.id === group) ?? groups[0];

    return chosen?.icons ?? options;
  }, [options, query, groups, group]);

  const readable = (name: string) => name.replace(/([a-z])([A-Z])/g, '$1 $2');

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

        <ScrollArea style={{ maxHeight: ICON_LIST_HEIGHT }}>
          <View className="flex-row flex-wrap justify-center gap-3">
            {matching.map((name) => {
              const active = name === value;

              return (
                <Pressable
                  key={name}
                  accessibilityRole="button"
                  accessibilityLabel={name}
                  accessibilityState={{ selected: active }}
                  onPress={() => {
                    onChange(name);
                    setOpen(false);
                  }}
                  className={cn(
                    'h-16 w-16 items-center justify-center gap-1 rounded-xl border active:opacity-70',
                    active ? 'border-primary bg-secondary' : 'border-border',
                  )}
                >
                  <Icon name={name} size={26} color={color} />
                </Pressable>
              );
            })}
          </View>
        </ScrollArea>
      </Overlay>
    </View>
  );
};
