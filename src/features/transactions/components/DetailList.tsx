import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Press } from '@/components/ui/Press';
import { Icon } from '@/components/icons/Icon';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/lib/theme';
import type { DetailRow } from '@/features/transactions/domain/details';

interface Props {
  rows: readonly DetailRow[];
  onPressRow?: (id: string) => void;
}

const tintStyle = (tint: string | undefined) =>
  tint ? { color: tint } : undefined;

const PAINT_JOIN = /( → | \/ )/;

const DetailValue = ({ row, muted }: { row: DetailRow; muted: string }) => {
  if (row.paint) {
    const paint = row.paint;

    return (
      <Text className="flex-1 text-right">
        {row.value.split(PAINT_JOIN).map((piece, at) => (
          <Text
            key={piece + String(at)}
            style={
              at % 2 === 1
                ? { color: muted }
                : tintStyle(paint[at / 2] ?? undefined)
            }
          >
            {piece}
          </Text>
        ))}
      </Text>
    );
  }

  if (row.chips) {
    return (
      <Text className="flex-1 text-right">
        {row.chips.map((chip, at) => (
          <Text key={chip.key} style={{ color: chip.color }}>
            {at > 0 ? ', ' : ''}
            {chip.label}
          </Text>
        ))}
      </Text>
    );
  }

  if (row.mark) {
    return (
      <View className="flex-1 flex-row items-center justify-end gap-1">
        <Icon
          name={row.mark}
          size={16}
          strokeWidth={2.4}
          color={row.tint ?? muted}
        />

        <Text style={tintStyle(row.tint)}>{row.value}</Text>
      </View>
    );
  }

  return (
    <Text
      variant={row.lead ? 'subheading' : undefined}
      className="flex-1 text-right"
      style={tintStyle(row.tint)}
    >
      {row.value}
    </Text>
  );
};

export const DetailList = ({ rows, onPressRow }: Props) => {
  const { t } = useTranslation();
  const theme = useTheme();

  return (
    <View>
      {rows.map((row, index) => (
        <Press
          key={row.id}
          disabled={!onPressRow}
          accessibilityRole={onPressRow ? 'button' : undefined}
          onPress={() => onPressRow?.(row.id)}
          className={`flex-row items-center gap-3 ${
            row.lead ? 'py-3' : 'py-2.5'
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

          <DetailValue row={row} muted={theme.mutedForeground} />
        </Press>
      ))}
    </View>
  );
};
