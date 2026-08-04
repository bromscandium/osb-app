import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { CustomOverlay } from '@/components/customs/CustomOverlay';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { LAYOUT } from '@/lib/spacing';
import { formatTime } from '@/lib/time/display';
import { usePreferencesStore } from '@/store/preferences';
import { cn } from '@/lib/utils';

interface Props {
  label: string;
  value: string;
  locale: string;
  nowLabel: string;
  closeLabel: string;
  onChange: (isoTimestamp: string) => void;
}

const HOURS = Array.from({ length: 24 }, (_, hour) => hour);
const MINUTES = Array.from({ length: 12 }, (_, step) => step * 5);

const pad = (value: number): string => String(value).padStart(2, '0');

export const CustomTimeField = ({
  label,
  value,
  locale,
  nowLabel,
  closeLabel,
  onChange,
}: Props) => {
  const selected = useMemo(() => new Date(value), [value]);
  const clock = usePreferencesStore((state) => state.clock);
  const timeZone = usePreferencesStore((state) => state.timeZone);
  const [open, setOpen] = useState(false);

  const apply = (hours: number, minutes: number) => {
    const next = new Date(selected);
    next.setHours(hours, minutes, 0, 0);
    onChange(next.toISOString());
  };

  const column = (
    values: number[],
    current: number,
    onPick: (value: number) => void,
  ) => (
    <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
      {values.map((entry) => {
        const active = entry === current;

        return (
          <Pressable
            key={entry}
            accessibilityRole="button"
            accessibilityLabel={pad(entry)}
            accessibilityState={{ selected: active }}
            onPress={() => onPick(entry)}
            className={cn(
              'items-center rounded-lg py-2 active:opacity-70',
              active && 'bg-secondary',
            )}
          >
            <Text variant="label" tone={active ? 'primary' : 'default'}>
              {pad(entry)}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );

  return (
    <View className="gap-1">
      <Text variant="label">{label}</Text>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={() => setOpen(true)}
        className="h-11 flex-row items-center rounded-lg border border-input bg-background px-3 active:opacity-70"
      >
        <Text className="flex-1">
          {formatTime(selected, locale, { clock, timeZone })}
        </Text>
      </Pressable>

      <CustomOverlay visible={open} onClose={() => setOpen(false)}>
        <Text variant="heading" className="pb-3">
          {label}
        </Text>

        <View className={cn('h-64 flex-row', LAYOUT.inlineGap)}>
          {column(HOURS, selected.getHours(), (hours) =>
            apply(hours, selected.getMinutes()),
          )}
          {column(
            MINUTES,
            Math.round(selected.getMinutes() / 5) * 5,
            (minutes) => apply(selected.getHours(), minutes),
          )}
        </View>

        <View className={cn('flex-row pt-3', LAYOUT.inlineGap)}>
          <View className="flex-1">
            <Button
              variant="outline"
              label={nowLabel}
              onPress={() => {
                const now = new Date();
                apply(now.getHours(), now.getMinutes());
                setOpen(false);
              }}
            />
          </View>
          <View className="flex-1">
            <Button
              variant="ghost"
              label={closeLabel}
              onPress={() => setOpen(false)}
            />
          </View>
        </View>
      </CustomOverlay>
    </View>
  );
};
