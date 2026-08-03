import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Modal, Pressable, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import {
  addMonths,
  buildMonth,
  isoDay,
  startOfMonth,
  weekdayLabels,
  withDayOf,
} from '@/features/calendar/month';
import { useTheme } from '@/lib/theme';
import { cn } from '@/lib/utils';

interface Props {
  label: string;
  value: string;
  locale: string;
  todayLabel: string;
  closeLabel: string;
  onChange: (isoTimestamp: string) => void;
}

export const CustomCalendarField = ({
  label,
  value,
  locale,
  todayLabel,
  closeLabel,
  onChange,
}: Props) => {
  const theme = useTheme();
  const selected = useMemo(() => new Date(value), [value]);

  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(() => startOfMonth(selected));

  const weeks = useMemo(() => buildMonth(month), [month]);
  const labels = useMemo(() => weekdayLabels(locale), [locale]);

  const pick = (day: Date) => {
    onChange(withDayOf(selected, day).toISOString());
    setOpen(false);
  };

  return (
    <View className="gap-1">
      <Text variant="label">{label}</Text>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={() => {
          setMonth(startOfMonth(selected));
          setOpen(true);
        }}
        className="h-11 flex-row items-center rounded-lg border border-input bg-background px-3 active:opacity-70"
      >
        <Text className="flex-1">
          {new Intl.DateTimeFormat(locale, { dateStyle: 'full' }).format(
            selected,
          )}
        </Text>
      </Pressable>

      <Modal
        visible={open}
        animationType="fade"
        transparent
        onRequestClose={() => setOpen(false)}
      >
        <Pressable
          className="flex-1 items-center justify-center bg-black/50 px-6"
          onPress={() => setOpen(false)}
        >
          <Pressable
            className="w-full rounded-xl border border-border bg-card p-4"
            onPress={(event) => event.stopPropagation()}
          >
            <View className="mb-3 flex-row items-center">
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="<"
                onPress={() => setMonth((current) => addMonths(current, -1))}
                className="h-10 w-10 items-center justify-center rounded-lg active:opacity-70"
              >
                <ChevronLeft color={theme.foreground} size={20} />
              </Pressable>

              <Text variant="subheading" className="flex-1 text-center">
                {new Intl.DateTimeFormat(locale, {
                  month: 'long',
                  year: 'numeric',
                }).format(month)}
              </Text>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel=">"
                onPress={() => setMonth((current) => addMonths(current, 1))}
                className="h-10 w-10 items-center justify-center rounded-lg active:opacity-70"
              >
                <ChevronRight color={theme.foreground} size={20} />
              </Pressable>
            </View>

            <View className="flex-row">
              {labels.map((weekday) => (
                <View key={weekday} className="flex-1 items-center pb-1">
                  <Text variant="caption">{weekday}</Text>
                </View>
              ))}
            </View>

            {weeks.map((week) => (
              <View key={week[0]?.key} className="flex-row">
                {week.map((day) => {
                  const isSelected = day.key === isoDay(selected);

                  return (
                    <Pressable
                      key={day.key}
                      accessibilityRole="button"
                      accessibilityLabel={day.key}
                      accessibilityState={{ selected: isSelected }}
                      onPress={() => pick(day.date)}
                      className="flex-1 items-center py-1"
                    >
                      <View
                        className={cn(
                          'h-10 w-10 items-center justify-center rounded-lg',
                          isSelected && 'bg-primary',
                          !isSelected && day.isToday && 'border border-border',
                        )}
                      >
                        <Text
                          tone={day.inCurrentMonth ? 'default' : 'muted'}
                          style={
                            isSelected ? { color: theme.background } : undefined
                          }
                        >
                          {day.dayOfMonth}
                        </Text>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            ))}

            <View className="mt-3 flex-row gap-2">
              <View className="flex-1">
                <Button
                  variant="outline"
                  label={todayLabel}
                  onPress={() => pick(new Date())}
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
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
};
