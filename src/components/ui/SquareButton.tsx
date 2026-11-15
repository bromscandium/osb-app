import { Icon } from '@/components/icons/Icon';
import type { IconName } from '@/components/icons/names';
import { Press } from '@/components/ui/Press';
import { useSquare } from '@/hooks/useSquare';
import { cn } from '@/lib/cn';
import { useTheme } from '@/lib/theme';

type Look = 'outline' | 'field' | 'primary' | 'muted';

interface Props {
  icon: IconName;
  label: string;
  onPress: () => void;
  side?: number;
  wide?: number;
  round?: boolean;
  look?: Look;
  tone?: string;
  iconSize?: number;
  strokeWidth?: number;
  disabled?: boolean;
  selected?: boolean;
  children?: React.ReactNode;
}

const FRAMES: Record<Look, string> = {
  outline: 'border border-border',
  field: 'border border-input',
  primary: 'bg-primary',
  muted: 'bg-muted',
};

const lookColour = (look: Look, theme: ReturnType<typeof useTheme>): string =>
  look === 'primary' ? theme.background : theme.foreground;

export const SquareButton = ({
  icon,
  label,
  onPress,
  side = 48,
  wide,
  round = false,
  look = 'outline',
  tone,
  iconSize = 18,
  strokeWidth,
  disabled = false,
  selected,
  children,
}: Props) => {
  const theme = useTheme();
  const square = useSquare();
  const box = square(side);

  const colour = tone ?? lookColour(look, theme);

  return (
    <Press
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled, selected }}
      disabled={disabled}
      onPress={onPress}
      tap={{ kind: 'square', label, icon }}
      style={{
        height: box.height,
        width: wide ? square(wide).width : box.width,
      }}
      className={cn(
        'items-center justify-center',
        round ? 'rounded-full' : 'rounded-lg',
        FRAMES[look],
        disabled && 'opacity-40',
      )}
    >
      <Icon
        name={icon}
        size={iconSize}
        color={colour}
        strokeWidth={strokeWidth}
      />
      {children}
    </Press>
  );
};
