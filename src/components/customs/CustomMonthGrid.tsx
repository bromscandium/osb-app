import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useMemo } from 'react';
import { Pressable, View } from 'react-native';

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
  onMonthChange: (month: Date) => void;
  onSelect: (day: CalendarDay) => void;
  /** Caption under the month name, such as its total. */
  subtitle?: string;
  /** A colour marks a day that has activity; null leaves it unmarked. */
  markFor?: (key: string) => string | null;
}

/**
 * The one month grid. The calendar tab and the date field render the same
 * component so a day cell cannot mean one thing in one place and another
 * somewhere else — they previously shared only the month arithmetic and had
 * already drifted apart in size and shape.
 */
export const CustomMonthGrid = ({
  month,
  locale,
  selectedKey,
  onMonthChange,
  onSelect,
  subtitle,
  markFor,
}: Props) => {
  const theme = useTheme();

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

      {weeks.map((week) => (
        <View key={week[0]?.key} className="flex-row">
          {week.map((day) => {
            const isSelected = day.key === selectedKey;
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
                {/* A day is a circle, selected or not, so the highlight only
                    fills a shape the grid already implies. */}
                <View
                  className={cn(
                    'h-10 w-10 items-center justify-center rounded-full',
                    isSelected && 'bg-primary',
                    !isSelected && day.isToday && 'border border-border',
                  )}
                >
                  <Text
                    variant="label"
                    tone={
                      isSelected
                        ? 'onPrimary'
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
    </View>
  );
};
