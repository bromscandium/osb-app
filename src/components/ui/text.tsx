import { cva, type VariantProps } from 'class-variance-authority';
import { Text as RNText } from 'react-native';

import { cn } from '@/lib/utils';

const textVariants = cva('text-foreground', {
  variants: {
    variant: {
      title: 'text-3xl font-bold tracking-tight',
      heading: 'text-xl font-semibold',
      subheading: 'text-base font-medium',
      body: 'text-base',
      label: 'text-sm font-medium',
      caption: 'text-xs text-muted-foreground',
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

export const Text = ({ className, variant, tone, ...props }: Props) => (
  <RNText
    className={cn(textVariants({ variant, tone }), className)}
    {...props}
  />
);
