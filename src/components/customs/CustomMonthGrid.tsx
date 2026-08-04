import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { Animated, Easing, Pressable, View } from 'react-native';

import { Text } from '@/components/ui/text';
import {
  addMonths,
  buildMonth,
  weekdayLabels,
  type CalendarDay,
} from '@/features/calendar/month';
import { useTheme } from '@/lib/theme';
import { cn } from '@/lib/utils';

interface Props {
  month: Date;
  locale: string;
  selectedKey: string;
  rangeEndKey?: string;
  onMonthChange: (month: Date) => void;
  onSelect: (day: CalendarDay) => void;

  subtitle?: string;

  markFor?: (key: string) => string | null;
}

export const CustomMonthGrid = ({
  month,
  locale,
  selectedKey,
  rangeEndKey,
  onMonthChange,
  onSelect,
  subtitle,
  markFor,
}: Props) => {
  const theme = useTheme();
  const [fade] = useState(() => new Animated.Value(1));

  const monthKey = `${month.getFullYear()}-${month.getMonth()}`;

  useEffect(() => {
    fade.setValue(0);

    const animation = Animated.timing(fade, {
      toValue: 1,
      duration: 180,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });

    animation.start();

    return () => animation.stop();
  }, [monthKey, fade]);

  const weeks = useMemo(() => buildMonth(month), [month]);
  const labels = useMemo(() => weekdayLabels(locale), [locale]);

  return (
    <View>
      <View className="flex-row items-center">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="<"
          onPress={() => onMonthChange(addMonths(month, -1))}
          className="h-10 w-10 items-center justify-center rounded-lg active:opacity-70"
        >
          <ChevronLeft color={theme.foreground} size={20} />
        </Pressable>

        <View className="flex-1 items-center">
          <Text variant="subheading">
            {new Intl.DateTimeFormat(locale, {
              month: 'long',
              year: 'numeric',
            }).format(month)}
          </Text>
          {subtitle ? <Text variant="caption">{subtitle}</Text> : null}
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel=">"
          onPress={() => onMonthChange(addMonths(month, 1))}
          className="h-10 w-10 items-center justify-center rounded-lg active:opacity-70"
        >
          <ChevronRight color={theme.foreground} size={20} />
        </Pressable>
      </View>

      <View className="flex-row pt-1">
        {labels.map((weekday) => (
          <View key={weekday} className="flex-1 items-center">
            <Text variant="caption">{weekday}</Text>
          </View>
        ))}
      </View>

      <Animated.View style={{ opacity: fade }}>
        {weeks.map((week) => (
          <View key={week[0]?.key} className="flex-row">
            {week.map((day) => {
              const isSelected =
                day.key === selectedKey || day.key === rangeEndKey;
              const inRange =
                rangeEndKey !== undefined &&
                day.key > selectedKey &&
                day.key < rangeEndKey;
              const mark = markFor?.(day.key) ?? null;

              return (
                <Pressable
                  key={day.key}
                  accessibilityRole="button"
                  accessibilityLabel={day.key}
                  accessibilityState={{ selected: isSelected }}
                  onPress={() => onSelect(day)}
                  className="flex-1 items-center py-1"
                >
                  <View
                    style={{ width: 40, height: 40, borderRadius: 20 }}
                    className={cn(
                      'items-center justify-center overflow-hidden',
                      isSelected && 'bg-primary',
                      !isSelected && inRange && 'bg-secondary',
                      !isSelected &&
                        !inRange &&
                        day.isToday &&
                        'border border-border',
                    )}
                  >
                    <Text
                      variant="label"
                      tone={
                        isSelected
                          ? 'onPrimary'
                          : inRange
                            ? 'primary'
                            : day.inCurrentMonth
                              ? 'default'
                              : 'muted'
                      }
                    >
                      {day.dayOfMonth}
                    </Text>
                  </View>

                  <View className="h-1.5 pt-0.5">
                    {mark ? (
                      <View
                        className="h-1 w-1 rounded-full"
                        style={{ backgroundColor: mark }}
                      />
                    ) : null}
                  </View>
                </Pressable>
              );
            })}
          </View>
        ))}
      </Animated.View>
    </View>
  );
};
