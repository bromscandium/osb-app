import { View } from 'react-native';

import { Press } from '@/components/ui/Press';
import { Choice } from '@/components/ui/Choice';
import { Text } from '@/components/ui/Text';

interface Props {
  label: string;
  hint?: string;
  value: boolean;
  disabled?: boolean;
  onValueChange: (value: boolean) => void;
}

export const ToggleRow = ({
  label,
  hint,
  value,
  disabled,
  onValueChange,
}: Props) => (
  <Press
    accessibilityRole="switch"
    accessibilityLabel={label}
    accessibilityState={{ checked: value, disabled }}
    disabled={disabled}
    onPress={() => onValueChange(!value)}
    className="flex-row items-center gap-3 py-3 active:opacity-70"
  >
    <View className="flex-1 gap-1">
      <Text tone={disabled ? 'muted' : 'default'}>{label}</Text>
      {hint ? <Text variant="caption">{hint}</Text> : null}
    </View>

    <View
      pointerEvents="none"
      accessible={false}
      importantForAccessibility="no-hide-descendants"
    >
      <Choice checked={value} disabled={disabled} />
    </View>
  </Press>
);
