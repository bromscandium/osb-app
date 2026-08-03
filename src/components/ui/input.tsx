import { TextInput } from 'react-native';

import { useTheme } from '@/lib/theme';
import { scaledFont } from '@/lib/theme/typography';
import { usePreferencesStore } from '@/store/preferences';
import { cn } from '@/lib/utils';

type Props = React.ComponentProps<typeof TextInput>;

/** Text and placeholder colours come from the palette, never from a default. */
export const Input = ({ className, style, ...props }: Props) => {
  const palette = useTheme();
  const fontScale = usePreferencesStore((state) => state.fontScale);

  return (
    <TextInput
      placeholderTextColor={palette.mutedForeground}
      selectionColor={palette.primary}
      cursorColor={palette.primary}
      style={[
        scaledFont('body', fontScale),
        { color: palette.foreground },
        style,
      ]}
      className={cn(
        'h-11 rounded-lg border border-input bg-background px-3',
        className,
      )}
      {...props}
    />
  );
};
