import { Pressable, View } from 'react-native';

import { Switch } from '@/components/ui/Switch';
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
  <Pressable
    accessibilityRole="switch"
    accessibilityLabel={label}
    accessibilityState={{ checked: value, disabled }}
    disabled={disabled}
    onPress={() => onValueChange(!value)}
    className="flex-row items-center gap-3 py-3 active:opacity-70"
  >
    <View className="flex-1 gap-1">
      <Text>{label}</Text>
      {hint ? <Text variant="caption">{hint}</Text> : null}
    </View>

    <View
      pointerEvents="none"
      accessible={false}
      importantForAccessibility="no-hide-descendants"
    >
      <Switch value={value} disabled={disabled} onValueChange={onValueChange} />
    </View>
  </Pressable>
);
