import { View } from 'react-native';

import { LAYOUT } from '@/config/spacing';
import { cn } from '@/lib/cn';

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
