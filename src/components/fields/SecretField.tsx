import Eye from 'lucide-react-native/icons/eye';
import EyeOff from 'lucide-react-native/icons/eye-off';
import { useState } from 'react';
import { View } from 'react-native';

import { Press } from '@/components/ui/Press';
import { Input } from '@/components/ui/Input';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/lib/theme';

type InputProps = React.ComponentProps<typeof Input>;

interface Props extends Omit<InputProps, 'secureTextEntry'> {
  label?: string;
  revealLabel: string;
  hideLabel: string;
}

export const SecretField = ({
  label,
  revealLabel,
  hideLabel,
  ...props
}: Props) => {
  const theme = useTheme();
  const [revealed, setRevealed] = useState(false);

  return (
    <View className="gap-1">
      {label ? <Text variant="label">{label}</Text> : null}

      <View className="justify-center">
        <Input
          {...props}
          secureTextEntry={!revealed}
          autoCapitalize="none"
          autoCorrect={false}
          className="pr-12"
        />

        <Press
          accessibilityRole="button"
          accessibilityLabel={revealed ? hideLabel : revealLabel}
          onPress={() => setRevealed((current) => !current)}
          hitSlop={8}
          className="absolute right-2 h-9 w-9 items-center justify-center rounded-lg active:opacity-70"
        >
          {revealed ? (
            <EyeOff color={theme.mutedForeground} size={18} />
          ) : (
            <Eye color={theme.mutedForeground} size={18} />
          )}
        </Press>
      </View>
    </View>
  );
};
