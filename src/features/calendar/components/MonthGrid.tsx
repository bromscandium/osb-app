import { useMemo } from 'react';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import {
  buildMonth,
  weekdayLabels,
  type CalendarDay,
} from '@/features/calendar/domain/month';
import { useSquare } from '@/hooks/useSquare';
import { useTheme } from '@/lib/theme';

interface Props {
  month: Date;
  locale: string;
  selectedKey: string;
  rangeEndKey?: string;
  onSelect: (day: CalendarDay) => void;

  markFor?: (key: string) => string[];
}

const CELL = 40;

export const MonthGrid = ({
  month,
  locale,
  selectedKey,
  rangeEndKey,
  onSelect,
  markFor,
}: Props) => {
  const theme = useTheme();
  const square = useSquare();
  const cell = square(CELL);

  const weeks = useMemo(() => buildMonth(month), [month]);
  const labels = useMemo(() => weekdayLabels(locale), [locale]);

  return (
    <View>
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
                      ...cell,
                      borderRadius: cell.width / 2,
                      backgroundColor: isSelected
                        ? theme.primary
                        : inRange
                          ? `${theme.primary}40`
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
