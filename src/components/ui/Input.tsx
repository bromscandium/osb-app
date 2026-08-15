import { TextInput } from 'react-native';

import { useTheme } from '@/lib/theme';
import { scaledFont } from '@/lib/theme/typography';
import { useAppearanceStore } from '@/store/appearance';
import { cn } from '@/lib/cn';

type Props = React.ComponentProps<typeof TextInput>;

export const Input = ({ className, style, multiline, ...props }: Props) => {
  const palette = useTheme();
  const fontScale = useAppearanceStore((state) => state.fontScale);

  return (
    <TextInput
      placeholderTextColor={palette.mutedForeground}
      selectionColor={palette.primary}
      cursorColor={palette.primary}
      multiline={multiline}
      style={[
        scaledFont('body', fontScale),
        { color: palette.foreground },
        multiline ? { textAlignVertical: 'top' as const } : null,
        style,
      ]}
      className={cn(
        'rounded-lg border border-input bg-background px-3',
        multiline ? 'max-h-40 min-h-11 py-2' : 'h-11',
        className,
      )}
      {...props}
    />
  );
};
