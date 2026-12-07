import { Platform, TextInput } from 'react-native';

import { useTheme } from '@/lib/theme';
import { scaledFont } from '@/lib/theme/typography';
import { useTextScale } from '@/hooks/useTextScale';
import { useUiScale } from '@/hooks/useSquare';
import { cn } from '@/lib/cn';

type Props = React.ComponentProps<typeof TextInput>;

export const Input = ({ className, style, multiline, ...props }: Props) => {
  const palette = useTheme();
  const { scale, fromSystem } = useTextScale();
  const box = Math.round(52 * useUiScale());

  return (
    <TextInput
      allowFontScaling={fromSystem}
      placeholderTextColor={palette.mutedForeground}
      selectionColor={palette.primary}
      cursorColor={palette.primary}
      multiline={multiline}
      style={[
        scaledFont('body', scale, Platform.OS),
        { includeFontPadding: false },
        { color: palette.foreground },
        {
          textAlignVertical: multiline ? ('top' as const) : ('center' as const),
        },
        multiline ? { minHeight: box } : { paddingVertical: 0, height: box },
        style,
      ]}
      className={cn(
        'rounded-lg border border-input bg-background px-3',
        multiline && 'max-h-40 py-3',
        className,
      )}
      {...props}
    />
  );
};
