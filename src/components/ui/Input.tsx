import { TextInput } from 'react-native';

import { useTheme } from '@/lib/theme';
import { scaledFont } from '@/lib/theme/typography';
import { useTextScale } from '@/hooks/useTextScale';
import { cn } from '@/lib/cn';

type Props = React.ComponentProps<typeof TextInput>;

export const Input = ({ className, style, multiline, ...props }: Props) => {
  const palette = useTheme();
  const { scale, fromSystem } = useTextScale();

  return (
    <TextInput
      allowFontScaling={fromSystem}
      placeholderTextColor={palette.mutedForeground}
      selectionColor={palette.primary}
      cursorColor={palette.primary}
      multiline={multiline}
      style={[
        scaledFont('body', scale),
        { includeFontPadding: false },
        { color: palette.foreground },
        {
          textAlignVertical: multiline ? ('top' as const) : ('center' as const),
        },
        multiline ? null : { paddingVertical: 0 },
        style,
      ]}
      className={cn(
        'rounded-lg border border-input bg-background px-3',
        multiline ? 'max-h-40 min-h-13 py-3' : 'h-13',
        className,
      )}
      {...props}
    />
  );
};
