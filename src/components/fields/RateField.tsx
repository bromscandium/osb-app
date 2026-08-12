import { Pressable, View } from 'react-native';

import { Icon } from '@/components/icons/Icon';
import { Input } from '@/components/ui/Input';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/lib/theme';

interface Props {
  label: string;
  hint: string;
  value: string;
  placeholder: string;
  fetchLabel: string;
  onChange: (value: string) => void;
  onFetch: () => void;
}

export const RateField = ({
  label,
  hint,
  value,
  placeholder,
  fetchLabel,
  onChange,
  onFetch,
}: Props) => {
  const theme = useTheme();

  return (
    <View className="gap-1">
      <Text variant="label">{label}</Text>

      <View className="flex-row items-center gap-2">
        <Input
          className="flex-1"
          value={value}
          onChangeText={onChange}
          placeholder={placeholder}
          keyboardType="decimal-pad"
        />

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={fetchLabel}
          onPress={onFetch}
          className="h-11 w-11 items-center justify-center rounded-lg border border-border active:opacity-70"
        >
          <Icon name="RefreshCw" color={theme.foreground} size={18} />
        </Pressable>
      </View>

      <Text variant="caption">{hint}</Text>
    </View>
  );
};
