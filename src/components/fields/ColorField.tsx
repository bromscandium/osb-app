import { Check } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { Stack } from '@/components/layout/Stack';

import { Text } from '@/components/ui/Text';
import { ENTITY_COLORS } from '@/features/appearance/domain/entity-colors';

interface Props {
  label: string;
  value: string;
  onChange: (color: string) => void;
}

export const ColorField = ({ label, value, onChange }: Props) => (
  <Stack gap="inline">
    <Text variant="label">{label}</Text>

    <View className="flex-row flex-wrap gap-2">
      {ENTITY_COLORS.map((color) => {
        const active = color === value;

        return (
          <Pressable
            key={color}
            accessibilityRole="button"
            accessibilityLabel={color}
            accessibilityState={{ selected: active }}
            onPress={() => onChange(color)}
            className="h-9 w-9 items-center justify-center rounded-full active:opacity-70"
            style={{ backgroundColor: color }}
          >
            {active ? (
              <Check color="#FFFFFF" size={16} strokeWidth={3} />
            ) : null}
          </Pressable>
        );
      })}
    </View>
  </Stack>
);
