import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';

import { CustomMonthGrid } from '@/components/customs/CustomMonthGrid';
import { CustomOverlay } from '@/components/customs/CustomOverlay';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { isoDay, startOfMonth, withDayOf } from '@/features/calendar/month';
import { LAYOUT } from '@/lib/spacing';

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
  const selected = useMemo(() => new Date(value), [value]);

  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(() => startOfMonth(selected));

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

      <CustomOverlay visible={open} onClose={() => setOpen(false)}>
        <CustomMonthGrid
          month={month}
          locale={locale}
          selectedKey={isoDay(selected)}
          onMonthChange={setMonth}
          onSelect={(day) => pick(day.date)}
        />

        <View className={`flex-row pt-3 ${LAYOUT.inlineGap}`}>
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
      </CustomOverlay>
    </View>
  );
};
