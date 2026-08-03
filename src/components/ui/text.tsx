import { cva, type VariantProps } from 'class-variance-authority';
import { Text as RNText } from 'react-native';

import { useTheme, type Palette } from '@/lib/theme';
import { scaledFont } from '@/lib/theme/typography';
import { usePreferencesStore } from '@/store/preferences';
import { cn } from '@/lib/utils';

const textVariants = cva('', {
  variants: {
    variant: {
      title: 'font-bold tracking-tight',
      heading: 'font-semibold',
      subheading: 'font-medium',
      body: '',
      label: 'font-medium',
      caption: '',
    },
  },
  defaultVariants: { variant: 'body' },
});

export const textTones = [
  'default',
  'muted',
  'income',
  'expense',
  'transfer',
  'destructive',
  'primary',
  'onPrimary',
] as const;

export type TextTone = (typeof textTones)[number];

/**
 * Colour is resolved here, from the palette, for every piece of text in the
 * app. Relying on utility classes alone left text taking a platform default in
 * places NativeWind could not reach — which is how a dark theme ended up with
 * black text in an input.
 */
const toneColor = (palette: Palette, tone: TextTone): string => {
  switch (tone) {
    case 'muted':
      return palette.mutedForeground;
    case 'income':
      return palette.income;
    case 'expense':
      return palette.expense;
    case 'transfer':
      return palette.transfer;
    case 'destructive':
      return palette.destructive;
    case 'primary':
      return palette.primary;
    case 'onPrimary':
      return palette.background;
    default:
      return palette.foreground;
  }
};

interface Props
  extends
    React.ComponentProps<typeof RNText>,
    VariantProps<typeof textVariants> {
  tone?: TextTone;
}

export const Text = ({
  className,
  variant = 'body',
  tone,
  style,
  ...props
}: Props) => {
  const palette = useTheme();
  const fontScale = usePreferencesStore((state) => state.fontScale);
  const useSystemFontScale = usePreferencesStore(
    (state) => state.useSystemFontScale,
  );

  const resolvedTone: TextTone =
    tone ?? (variant === 'caption' ? 'muted' : 'default');

  return (
    <RNText
      allowFontScaling={useSystemFontScale}
      style={[
        scaledFont(variant ?? 'body', fontScale),
        { color: toneColor(palette, resolvedTone) },
        style,
      ]}
      className={cn(textVariants({ variant }), className)}
      {...props}
    />
  );
};
