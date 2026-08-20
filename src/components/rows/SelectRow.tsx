import { Check } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { LAYOUT } from '@/config/spacing';
import { cn } from '@/lib/cn';
import { useTheme } from '@/lib/theme';

interface Props {
  name: string;
  subtitle?: string | null;
  trailing?: string | null;
  leading?: React.ReactNode;
  selected?: boolean;
  divided?: boolean;
  onPress: () => void;
}

export const SelectRow = ({
  name,
  subtitle,
  trailing,
  leading,
  selected = false,
  divided = true,
  onPress,
}: Props) => {
  const theme = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={name}
      accessibilityState={{ selected }}
      onPress={onPress}
      className={cn(
        'flex-row items-center py-3 active:opacity-70',
        divided && 'border-b border-border',
        LAYOUT.inlineGap,
      )}
    >
      {leading}

      <View className="flex-1">
        <Text numberOfLines={1}>{name}</Text>
        {subtitle ? (
          <Text variant="caption" numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>

      {trailing ? <Text variant="caption">{trailing}</Text> : null}

      {selected ? (
        <Check color={theme.primary} size={18} strokeWidth={2.2} />
      ) : null}
    </Pressable>
  );
};
