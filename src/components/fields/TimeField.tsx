import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { Overlay } from '@/components/overlays/Overlay';
import { OverlayTitle } from '@/components/overlays/OverlayTitle';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { LAYOUT } from '@/config/spacing';
import { formatTime } from '@/lib/time/display';
import { fromTwelve, toTwelve, usesTwelve } from '@/lib/time/clock';
import { useFormattingStore } from '@/store/formatting';
import { cn } from '@/lib/cn';

interface Props {
  label: string;
  value: string;
  locale: string;
  nowLabel: string;
  closeLabel: string;
  saveLabel: string;
  onChange: (isoTimestamp: string) => void;
}

const HOURS_24 = Array.from({ length: 24 }, (_, hour) => hour);
const HOURS_12 = Array.from({ length: 12 }, (_, at) => at + 1);
const MINUTES = Array.from({ length: 12 }, (_, step) => step * 5);
const HALVES = [false, true];

const pad = (value: number): string => String(value).padStart(2, '0');

export const TimeField = ({
  label,
  value,
  locale,
  nowLabel,
  closeLabel,
  saveLabel,
  onChange,
}: Props) => {
  const clock = useFormattingStore((state) => state.clock);
  const timeZone = useFormattingStore((state) => state.timeZone);

  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(value);

  const selected = useMemo(() => new Date(value), [value]);
  const chosen = useMemo(() => new Date(draft), [draft]);

  const twelve = usesTwelve(
    locale,
    clock === 'system' ? undefined : clock === 'h12',
  );

  const parts = toTwelve(chosen.getHours());

  const move = (hours: number, minutes: number) => {
    const next = new Date(chosen);
    next.setHours(hours, minutes, 0, 0);
    setDraft(next.toISOString());
  };

  const halfLabel = (afternoon: boolean) =>
    formatTime(new Date(2026, 0, 1, afternoon ? 13 : 1), locale, {
      clock: 'h12',
      timeZone,
    })
      .replace(/[\d:\s]/g, '')
      .trim() || (afternoon ? 'PM' : 'AM');

  const column = <T,>(
    values: readonly T[],
    isActive: (entry: T) => boolean,
    label: (entry: T) => string,
    onPick: (entry: T) => void,
  ) => (
    <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
      {values.map((entry, at) => {
        const active = isActive(entry);

        return (
          <Pressable
            key={at}
            accessibilityRole="button"
            accessibilityLabel={label(entry)}
            accessibilityState={{ selected: active }}
            onPress={() => onPick(entry)}
            className={cn(
              'items-center rounded-lg py-2 active:opacity-70',
              active && 'bg-secondary',
            )}
          >
            <Text variant="label" tone={active ? 'primary' : 'default'}>
              {label(entry)}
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
        onPress={() => {
          setDraft(value);
          setOpen(true);
        }}
        className="h-11 flex-row items-center rounded-lg border border-input bg-background px-3 active:opacity-70"
      >
        <Text className="flex-1" numberOfLines={1}>
          {formatTime(selected, locale, { clock, timeZone })}
        </Text>
      </Pressable>

      <Overlay visible={open} onClose={() => setOpen(false)}>
        <OverlayTitle>{label}</OverlayTitle>

        <Text variant="caption" className="pb-3">
          {formatTime(chosen, locale, { clock, timeZone })}
        </Text>

        <View className={cn('h-64 flex-row', LAYOUT.inlineGap)}>
          {twelve
            ? column(
                HOURS_12,
                (hour) => hour === parts.hour,
                (hour) => pad(hour),
                (hour) =>
                  move(
                    fromTwelve({ hour, afternoon: parts.afternoon }),
                    chosen.getMinutes(),
                  ),
              )
            : column(
                HOURS_24,
                (hour) => hour === chosen.getHours(),
                (hour) => pad(hour),
                (hour) => move(hour, chosen.getMinutes()),
              )}

          {column(
            MINUTES,
            (minute) => minute === Math.round(chosen.getMinutes() / 5) * 5,
            (minute) => pad(minute),
            (minute) => move(chosen.getHours(), minute),
          )}

          {twelve
            ? column(
                HALVES,
                (afternoon) => afternoon === parts.afternoon,
                halfLabel,
                (afternoon) =>
                  move(
                    fromTwelve({ hour: parts.hour, afternoon }),
                    chosen.getMinutes(),
                  ),
              )
            : null}
        </View>

        <View className={cn('flex-row pt-3', LAYOUT.inlineGap)}>
          <View className="flex-1">
            <Button
              variant="ghost"
              label={closeLabel}
              onPress={() => setOpen(false)}
            />
          </View>

          <View className="flex-1">
            <Button
              variant="outline"
              label={nowLabel}
              onPress={() => {
                const now = new Date();
                move(now.getHours(), now.getMinutes());
              }}
            />
          </View>

          <View className="flex-1">
            <Button
              label={saveLabel}
              onPress={() => {
                onChange(draft);
                setOpen(false);
              }}
            />
          </View>
        </View>
      </Overlay>
    </View>
  );
};
