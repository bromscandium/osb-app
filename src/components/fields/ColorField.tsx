import Ban from 'lucide-react-native/icons/ban';
import Check from 'lucide-react-native/icons/check';
import { View } from 'react-native';
import { Stack } from '@/components/layout/Stack';

import { Press } from '@/components/ui/Press';
import { Text } from '@/components/ui/Text';
import { ENTITY_COLORS } from '@/features/appearance/domain/entity-colors';
import { useTheme } from '@/lib/theme';

interface Props {
  label: string;
  value: string;
  onChange: (color: string) => void;
  clearLabel?: string;
  onClear?: () => void;
}

export const ColorField = ({
  label,
  value,
  onChange,
  clearLabel,
  onClear,
}: Props) => {
  const theme = useTheme();

  return (
    <Stack gap="inline">
      <Text variant="label">{label}</Text>

      <View className="flex-row flex-wrap gap-2">
        {onClear ? (
          <Press
            accessibilityRole="button"
            accessibilityLabel={clearLabel}
            accessibilityState={{ selected: value === '' }}
            onPress={onClear}
            className="h-9 w-9 items-center justify-center rounded-full border border-border active:opacity-70"
          >
            <Ban color={theme.mutedForeground} size={16} strokeWidth={2} />
          </Press>
        ) : null}

        {ENTITY_COLORS.map((color) => {
          const active = color === value;

          return (
            <Press
              key={color}
              accessibilityRole="button"
              accessibilityLabel={color}
              accessibilityState={{ selected: active }}
              onPress={() => onChange(color)}
              className="h-9 w-9 items-center justify-center rounded-full active:opacity-70"
              style={{ backgroundColor: color }}
            >
              {active ? (
                <Check color={theme.onColor} size={16} strokeWidth={3} />
              ) : null}
            </Press>
          );
        })}
      </View>
    </Stack>
  );
};
