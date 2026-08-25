import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { useMemo } from 'react';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import {
  addMonths,
  buildMonth,
  monthTitle,
  weekdayLabels,
  type CalendarDay,
} from '@/features/calendar/domain/month';
import { useTheme } from '@/lib/theme';

interface Props {
  month: Date;
  locale: string;
  selectedKey: string;
  rangeEndKey?: string;
  onMonthChange: (month: Date) => void;
  onSelect: (day: CalendarDay) => void;

  subtitle?: string;

  markFor?: (key: string) => string[];
}

const CELL = 40;

export const MonthGrid = ({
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

  const weeks = useMemo(() => buildMonth(month), [month]);
  const labels = useMemo(() => weekdayLabels(locale), [locale]);

  const title = useMemo(() => monthTitle(month, locale), [month, locale]);

  return (
    <View>
      <View className="flex-row items-center">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="<"
          onPress={() => onMonthChange(addMonths(month, -1))}
          className="h-10 w-10 items-center justify-center rounded-full active:opacity-70"
        >
          <ChevronLeft color={theme.foreground} size={20} />
        </Pressable>

        <View className="flex-1 items-center px-1">
          <Text variant="subheading" numberOfLines={1}>
            {title}
          </Text>
          {subtitle ? (
            <Text variant="caption" numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel=">"
          onPress={() => onMonthChange(addMonths(month, 1))}
          className="h-10 w-10 items-center justify-center rounded-full active:opacity-70"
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

      <View>
        {weeks.map((week) => (
          <View key={week[0]?.key} className="flex-row">
            {week.map((day) => {
              const isSelected =
                day.key === selectedKey || day.key === rangeEndKey;
              const inRange =
                rangeEndKey !== undefined &&
                day.key > selectedKey &&
                day.key < rangeEndKey;
              const marks = markFor?.(day.key) ?? [];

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
                    className="items-center justify-center"
                    style={{
                      width: CELL,
                      height: CELL,
                      borderRadius: CELL / 2,
                      backgroundColor: isSelected
                        ? theme.primary
                        : inRange
                          ? theme.muted
                          : 'transparent',
                      borderWidth: day.isToday && !isSelected ? 1 : 0,
                      borderColor: theme.primary,
                    }}
                  >
                    <Text
                      variant="label"
                      tone={
                        isSelected
                          ? 'onPrimary'
                          : day.inCurrentMonth || inRange
                            ? 'default'
                            : 'muted'
                      }
                    >
                      {day.dayOfMonth}
                    </Text>
                  </View>

                  <View className="h-2 flex-row items-center gap-0.5 pt-0.5">
                    {marks.map((mark) => (
                      <View
                        key={mark}
                        className="h-1 w-1 rounded-full"
                        style={{ backgroundColor: mark }}
                      />
                    ))}
                  </View>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
    </View>
  );
};
