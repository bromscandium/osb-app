import { View, type ViewProps } from 'react-native';

import { LAYOUT } from '@/config/spacing';
import { cn } from '@/lib/cn';

const GAP = {
  section: LAYOUT.sectionGap,
  field: LAYOUT.fieldGap,
  inline: LAYOUT.inlineGap,
} as const;

interface Props extends ViewProps {
  gap?: keyof typeof GAP;
  row?: boolean;
}

export const Stack = ({
  gap = 'section',
  row = false,
  className,
  ...props
}: Props) => (
  <View
    className={cn(row && 'flex-row items-center', GAP[gap], className)}
    {...props}
  />
);
