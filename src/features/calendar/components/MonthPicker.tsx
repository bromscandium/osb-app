import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { useMemo } from 'react';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { addMonths, monthTitle } from '@/features/calendar/domain/month';
import { useTheme } from '@/lib/theme';

interface Props {
  month: Date;
  locale: string;
  subtitle?: string;
  onMonthChange: (month: Date) => void;
}

export const MonthPicker = ({
  month,
  locale,
  subtitle,
  onMonthChange,
}: Props) => {
  const theme = useTheme();

  const title = useMemo(() => monthTitle(month, locale), [month, locale]);

  return (
    <View className="flex-row items-center gap-2">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="<"
        onPress={() => onMonthChange(addMonths(month, -1))}
        className="h-10 w-10 items-center justify-center rounded-full border border-border active:opacity-70"
      >
        <ChevronLeft color={theme.foreground} size={18} />
      </Pressable>

      <View className="min-h-10 flex-1 items-center justify-center rounded-full border border-border px-3 py-1.5">
        <Text variant="label" numberOfLines={1}>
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
        className="h-10 w-10 items-center justify-center rounded-full border border-border active:opacity-70"
      >
        <ChevronRight color={theme.foreground} size={18} />
      </Pressable>
    </View>
  );
};
