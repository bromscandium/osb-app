import { cva, type VariantProps } from 'class-variance-authority';
import { Pressable } from 'react-native';

import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'flex-row items-center justify-center gap-2 rounded-lg active:opacity-80',
  {
    variants: {
      variant: {
        primary: 'bg-primary',
        secondary: 'bg-secondary',
        outline: 'border border-border bg-transparent',
        ghost: 'bg-transparent',
        destructive: 'bg-destructive',
      },
      size: {
        sm: 'h-9 px-3',
        md: 'h-11 px-4',
        lg: 'h-13 px-6',
        icon: 'h-11 w-11 px-0',
      },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
);

const labelVariants = cva('text-base font-medium', {
  variants: {
    variant: {
      primary: 'text-primary-foreground',
      secondary: 'text-secondary-foreground',
      outline: 'text-foreground',
      ghost: 'text-foreground',
      destructive: 'text-destructive-foreground',
    },
  },
  defaultVariants: { variant: 'primary' },
});

interface Props
  extends
    React.ComponentProps<typeof Pressable>,
    VariantProps<typeof buttonVariants> {
  label?: string;
}

export const Button = ({
  className,
  variant,
  size,
  label,
  disabled,
  children,
  ...props
}: Props) => (
  <Pressable
    accessibilityRole="button"
    disabled={disabled}
    className={cn(
      buttonVariants({ variant, size }),
      disabled && 'opacity-40',
      className,
    )}
    {...props}
  >
    {label ? (
      <Text className={labelVariants({ variant })}>{label}</Text>
    ) : (
      children
    )}
  </Pressable>
);
