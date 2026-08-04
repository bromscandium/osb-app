import { View } from 'react-native';

import { LAYOUT } from '@/lib/spacing';
import { cn } from '@/lib/utils';

type Props = React.ComponentProps<typeof View>;

export const Card = ({ className, ...props }: Props) => (
  <View
    className={cn(
      'rounded-xl border border-border bg-card',
      LAYOUT.card,
      className,
    )}
    {...props}
  />
);

export const CardHeader = ({ className, ...props }: Props) => (
  <View className={cn('mb-3 gap-1', className)} {...props} />
);

export const CardContent = ({ className, ...props }: Props) => (
  <View className={cn('gap-2', className)} {...props} />
);
