import { useMemo } from 'react';
import { View } from 'react-native';

import { Press } from '@/components/ui/Press';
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

const dayState = (
  day: CalendarDay,
  selectedKey: string,
  rangeEndKey?: string,
) => {
  const isSelected = day.key === selectedKey || day.key === rangeEndKey;
  const inRange =
    rangeEndKey !== undefined && day.key > selectedKey && day.key < rangeEndKey;

  return { isSelected, inRange };
};

const dayFill = (primary: string, isSelected: boolean, inRange: boolean) => {
  if (isSelected) return primary;

  return inRange ? `${primary}40` : 'transparent';
};

const dayTone = (day: CalendarDay, isSelected: boolean, inRange: boolean) => {
  if (isSelected) return 'onPrimary';

  return day.inCurrentMonth || inRange ? 'default' : 'muted';
};

const DayCell = ({
  day,
  selectedKey,
  rangeEndKey,
  marks,
  onSelect,
}: {
  day: CalendarDay;
  selectedKey: string;
  rangeEndKey?: string;
  marks: string[];
  onSelect: (day: CalendarDay) => void;
}) => {
  const theme = useTheme();
  const square = useSquare();
  const cell = square(CELL);
  const { isSelected, inRange } = dayState(day, selectedKey, rangeEndKey);

  return (
    <Press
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
          backgroundColor: dayFill(theme.primary, isSelected, inRange),
          borderWidth: day.isToday && !isSelected ? 1 : 0,
          borderColor: theme.primary,
        }}
      >
        <Text variant="label" tone={dayTone(day, isSelected, inRange)}>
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
    </Press>
  );
};

export const MonthGrid = ({
  month,
  locale,
  selectedKey,
  rangeEndKey,
  onSelect,
  markFor,
}: Props) => {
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
            {week.map((day) => (
              <DayCell
                key={day.key}
                day={day}
                selectedKey={selectedKey}
                rangeEndKey={rangeEndKey}
                marks={markFor?.(day.key) ?? []}
                onSelect={onSelect}
              />
            ))}
          </View>
        ))}
      </View>
    </View>
  );
};
