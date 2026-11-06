import { cva, type VariantProps } from 'class-variance-authority';
import { Pressable } from 'react-native';

import { Text, type TextTone } from '@/components/ui/Text';
import { cn } from '@/lib/cn';
import { useUiScale } from '@/hooks/useSquare';
import { logTap } from '@/lib/log/ui';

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
        sm: 'px-3',
        md: 'px-4',
        lg: 'px-6',
        icon: 'px-0',
      },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
);

const HEIGHTS = { sm: 36, md: 44, lg: 52, icon: 44 } as const;

const LABEL_TONES: Record<string, TextTone> = {
  primary: 'onPrimary',
  secondary: 'default',
  outline: 'default',
  ghost: 'default',
  destructive: 'onPrimary',
};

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
  style,
  onPress,
  ...props
}: Props) => {
  const side = Math.round(HEIGHTS[size ?? 'md'] * useUiScale());

  return (
    <Pressable
      style={[
        { minHeight: side },
        size === 'icon' ? { width: side } : null,
        typeof style === 'function' ? null : style,
      ]}
      accessibilityRole="button"
      disabled={disabled}
      onPress={
        onPress
          ? (event) => {
              logTap({
                kind: 'button',
                label: label ?? props.accessibilityLabel,
              });
              onPress(event);
            }
          : undefined
      }
      className={cn(
        buttonVariants({ variant, size }),
        disabled && 'opacity-40',
        className,
      )}
      {...props}
    >
      {label ? (
        <Text
          variant="label"
          numberOfLines={1}
          className="text-center"
          tone={LABEL_TONES[variant ?? 'primary']}
        >
          {label}
        </Text>
      ) : (
        children
      )}
    </Pressable>
  );
};
