import { Pressable, View } from 'react-native';

import { Icon } from '@/components/icons/Icon';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/lib/theme';

interface Props {
  label: string;
  previousLabel: string;
  nextLabel: string;
  latest?: boolean;
  onStep: (delta: number) => void;
  onPress: () => void;
}

export const PeriodBar = ({
  label,
  previousLabel,
  nextLabel,
  latest = false,
  onStep,
  onPress,
}: Props) => {
  const theme = useTheme();

  return (
    <View className="flex-row items-center gap-2">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={previousLabel}
        onPress={() => onStep(-1)}
        className="h-10 w-10 items-center justify-center rounded-full border border-border active:opacity-70"
      >
        <Icon name="ChevronLeft" color={theme.foreground} size={18} />
      </Pressable>

      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        className="h-10 flex-1 flex-row items-center justify-center gap-2 rounded-full border border-border active:opacity-70"
      >
        <Text variant="label">{label}</Text>
        <Icon name="ChevronDown" color={theme.mutedForeground} size={16} />
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={nextLabel}
        accessibilityState={{ disabled: latest }}
        disabled={latest}
        onPress={() => onStep(1)}
        className="h-10 w-10 items-center justify-center rounded-full border border-border active:opacity-70"
        style={{ opacity: latest ? 0.4 : 1 }}
      >
        <Icon
          name="ChevronRight"
          color={latest ? theme.mutedForeground : theme.foreground}
          size={18}
        />
      </Pressable>
    </View>
  );
};
