import { Eye, EyeOff } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { useTheme } from '@/lib/theme';

type InputProps = React.ComponentProps<typeof Input>;

interface Props extends Omit<InputProps, 'secureTextEntry'> {
  label?: string;
  revealLabel: string;
  hideLabel: string;
}

export const CustomSecretField = ({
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

        <Pressable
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
        </Pressable>
      </View>
    </View>
  );
};
