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
          className={`flex-row items-center gap-3 ${
            row.lead ? 'py-4' : 'py-3'
          } ${index === 0 ? '' : 'border-t border-border'}`}
        >
          <Icon
            name={row.icon}
            size={18}
            color={row.tint ?? theme.mutedForeground}
          />

          <Text variant="caption" className="w-28">
            {t(row.label)}
          </Text>

          {row.chips ? (
            <View className="flex-1 flex-row flex-wrap justify-end gap-2">
              {row.chips.map((chip) => (
                <View
                  key={chip.key}
                  className="rounded-full border px-3 py-1"
                  style={{
                    borderColor: chip.color,
                    backgroundColor: `${chip.color}1F`,
                  }}
                >
                  <Text variant="caption" style={{ color: chip.color }}>
                    {chip.label}
                  </Text>
                </View>
              ))}
            </View>
          ) : row.mark ? (
            <View className="flex-1 flex-row items-center justify-end gap-1">
              <Icon
                name={row.mark}
                size={16}
                strokeWidth={2.4}
                color={row.tint ?? theme.mutedForeground}
              />

              <Text style={row.tint ? { color: row.tint } : undefined}>
                {row.value}
              </Text>
            </View>
          ) : (
            <Text
              variant={row.lead ? 'subheading' : undefined}
              className="flex-1 text-right"
              style={row.tint ? { color: row.tint } : undefined}
            >
              {row.value}
            </Text>
          )}
        </Pressable>
      ))}
    </View>
  );
};
