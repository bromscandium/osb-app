import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Icon } from '@/components/icons/Icon';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/lib/theme';
import type { DetailRow } from '@/features/transactions/domain/details';

interface Props {
  rows: readonly DetailRow[];
  onPressRow?: (id: string) => void;
}

export const DetailList = ({ rows, onPressRow }: Props) => {
  const { t } = useTranslation();
  const theme = useTheme();

  return (
    <View>
      {rows.map((row, index) => (
        <Pressable
          key={row.id}
          disabled={!onPressRow}
          accessibilityRole={onPressRow ? 'button' : undefined}
          onPress={() => onPressRow?.(row.id)}
          className={`flex-row items-start gap-3 py-3 ${
            index === 0 ? '' : 'border-t border-border'
          }`}
        >
          <Icon
            name={row.icon}
            size={18}
            color={row.tint ?? theme.mutedForeground}
          />

          <Text variant="caption" className="w-28">
            {t(row.label)}
          </Text>

          <Text
            className="flex-1 text-right"
            style={row.tint ? { color: row.tint } : undefined}
          >
            {row.value}
          </Text>
        </Pressable>
      ))}
    </View>
  );
};
