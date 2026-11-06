import { Icon } from '@/components/icons/Icon';
import type { IconName } from '@/components/icons/names';
import { Press } from '@/components/ui/Press';
import { useTheme } from '@/lib/theme';
import { useSquare } from '@/hooks/useSquare';

const TINT = '26';

interface Props {
  icon: IconName;
  label: string;
  tone?: string;
  size?: number;
  side?: number;
  plain?: boolean;
  selected?: boolean;
  disabled?: boolean;
  onPress: () => void;
}

export const IconButton = ({
  icon,
  label,
  tone,
  size = 20,
  side = 44,
  plain = false,
  selected,
  disabled = false,
  onPress,
}: Props) => {
  const theme = useTheme();
  const square = useSquare();
  const colour = tone ?? theme.foreground;

  return (
    <Press
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      hitSlop={8}
      onPress={onPress}
      tap={{ kind: 'icon', label, icon }}
      style={[
        square(side),
        plain ? undefined : { backgroundColor: `${colour}${TINT}` },
      ]}
      className="items-center justify-center rounded-lg"
    >
      <Icon name={icon} size={size} color={colour} />
    </Press>
  );
};
