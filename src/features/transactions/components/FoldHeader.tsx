import { Icon } from '@/components/icons/Icon';
import { Press } from '@/components/ui/Press';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/lib/theme';

interface Props {
  label: string;
  open: boolean;
  onToggle: () => void;
}

export const FoldHeader = ({ label, open, onToggle }: Props) => {
  const theme = useTheme();

  return (
    <Press
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ expanded: open }}
      onPress={onToggle}
      className="flex-row items-center gap-2 py-2 active:opacity-70"
    >
      <Text variant="label" className="flex-1">
        {label}
      </Text>
      <Icon
        name={open ? 'ChevronUp' : 'ChevronDown'}
        size={18}
        color={theme.mutedForeground}
      />
    </Press>
  );
};
