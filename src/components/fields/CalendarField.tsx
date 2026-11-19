import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useSquare } from '@/hooks/useSquare';

import { Press } from '@/components/ui/Press';
import { MonthGrid } from '@/features/calendar/components/MonthGrid';
import { MonthPicker } from '@/features/calendar/components/MonthPicker';
import { Overlay } from '@/components/overlays/Overlay';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { FieldLabel } from './FieldLabel';
import {
  isoDay,
  startOfMonth,
  withDayOf,
} from '@/features/calendar/domain/month';

interface Props {
  label: string;
  quiet?: boolean;
  short?: boolean;
  value: string;
  locale: string;
  todayLabel: string;
  onChange: (isoTimestamp: string) => void;
}

export const CalendarField = ({
  label,
  quiet = false,
  short = false,
  value,
  locale,
  todayLabel,
  onChange,
}: Props) => {
  const square = useSquare();
  const selected = useMemo(() => new Date(value), [value]);

  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(() => startOfMonth(selected));

  const pick = (day: Date) => {
    onChange(withDayOf(selected, day).toISOString());
    setOpen(false);
  };

  return (
    <View className="gap-1">
      <FieldLabel label={label} quiet={quiet} />

      <Press
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={() => {
          setMonth(startOfMonth(selected));
          setOpen(true);
        }}
        style={{ height: square(52).height }}
        className="flex-row items-center rounded-lg border border-input bg-background px-3 active:opacity-70"
      >
        <Text className="flex-1" numberOfLines={1}>
          {new Intl.DateTimeFormat(locale, {
            dateStyle: short ? 'medium' : 'full',
          }).format(selected)}
        </Text>
      </Press>

      <Overlay visible={open} onClose={() => setOpen(false)}>
        <MonthPicker month={month} locale={locale} onMonthChange={setMonth} />

        <View className="pt-2">
          <MonthGrid
            month={month}
            locale={locale}
            selectedKey={isoDay(selected)}
            onSelect={(day) => pick(day.date)}
          />
        </View>

        <View className="pt-3">
          <Button label={todayLabel} onPress={() => pick(new Date())} />
        </View>
      </Overlay>
    </View>
  );
};
