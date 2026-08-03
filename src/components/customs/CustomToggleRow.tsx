import { View } from 'react-native';

import { Switch } from '@/components/ui/switch';
import { Text } from '@/components/ui/text';

interface Props {
  label: string;
  hint?: string;
  value: boolean;
  disabled?: boolean;
  onValueChange: (value: boolean) => void;
}

export const CustomToggleRow = ({
  label,
  hint,
  value,
  disabled,
  onValueChange,
}: Props) => (
  <View className="flex-row items-center gap-3 py-3">
    <View className="flex-1 gap-1">
      <Text>{label}</Text>
      {hint ? <Text variant="caption">{hint}</Text> : null}
    </View>
    <Switch value={value} disabled={disabled} onValueChange={onValueChange} />
  </View>
);
