import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Icon } from '@/components/icons/Icon';
import { EntityBadge } from '@/components/rows/EntityBadge';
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
          {row.filled ? (
            <EntityBadge
              name={row.value}
              icon={row.icon}
              color={row.tint ?? null}
              fallback={row.icon}
              size={28}
            />
          ) : (
            <Icon
              name={row.icon}
              size={18}
              color={row.tint ?? theme.mutedForeground}
            />
          )}

          <Text variant="caption" className="w-28">
            {t(row.label)}
          </Text>

          <Text
            variant={row.lead ? 'subheading' : undefined}
            className="flex-1 text-right"
            style={
              row.filled
                ? undefined
                : row.tint
                  ? { color: row.tint }
                  : undefined
            }
          >
            {row.value}
          </Text>

          {row.mark ? (
            <Icon
              name={row.mark}
              size={16}
              color={row.tint ?? theme.mutedForeground}
            />
          ) : null}
        </Pressable>
      ))}
    </View>
  );
};
