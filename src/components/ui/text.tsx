import { cva, type VariantProps } from 'class-variance-authority';
import { Text as RNText } from 'react-native';

import { usePreferencesStore } from '@/store/preferences';
import { scaledFont } from '@/lib/theme/typography';
import { cn } from '@/lib/utils';

const textVariants = cva('text-foreground', {
  variants: {
    variant: {
      title: 'font-bold tracking-tight',
      heading: 'font-semibold',
      subheading: 'font-medium',
      body: '',
      label: 'font-medium',
      caption: 'text-muted-foreground',
    },
    tone: {
      default: '',
      muted: 'text-muted-foreground',
      income: 'text-income',
      expense: 'text-expense',
      transfer: 'text-transfer',
      destructive: 'text-destructive',
    },
  },
  defaultVariants: { variant: 'body', tone: 'default' },
});

interface Props
  extends
    React.ComponentProps<typeof RNText>,
    VariantProps<typeof textVariants> {}

export const Text = ({ className, variant, tone, style, ...props }: Props) => {
  const fontScale = usePreferencesStore((state) => state.fontScale);
  const useSystemFontScale = usePreferencesStore(
    (state) => state.useSystemFontScale,
  );

  return (
    <RNText
      allowFontScaling={useSystemFontScale}
      style={[scaledFont(variant ?? 'body', fontScale), style]}
      className={cn(textVariants({ variant, tone }), className)}
      {...props}
    />
  );
};
