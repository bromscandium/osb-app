import { View } from 'react-native';

import { Press } from '@/components/ui/Press';
import { Icon } from '@/components/icons/Icon';
import { Text } from '@/components/ui/Text';
import { SquareButton } from '@/components/ui/SquareButton';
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
      <SquareButton
        icon="ChevronLeft"
        label={previousLabel}
        side={40}
        round
        onPress={() => onStep(-1)}
      />

      <Press
        accessibilityRole="button"
        onPress={onPress}
        className="min-h-10 flex-1 flex-row items-center justify-center gap-2 rounded-full border border-border active:opacity-70"
      >
        <Text variant="label">{label}</Text>
        <Icon name="ChevronDown" color={theme.mutedForeground} size={16} />
      </Press>

      <SquareButton
        icon="ChevronRight"
        label={nextLabel}
        side={40}
        round
        disabled={latest}
        onPress={() => onStep(1)}
      />
    </View>
  );
};
