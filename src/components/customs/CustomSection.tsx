import { View } from 'react-native';

import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { LAYOUT } from '@/lib/spacing';

interface Props {
  title?: string;
  hint?: string;
  footer?: string;
  children: React.ReactNode;
}

export const CustomSection = ({ title, hint, footer, children }: Props) => (
  <Card>
    {title ? (
      <Text variant="label" tone="muted">
        {title}
      </Text>
    ) : null}
    {hint ? <Text variant="caption">{hint}</Text> : null}
    <View className={LAYOUT.fieldGap}>{children}</View>
    {footer ? <Text variant="caption">{footer}</Text> : null}
  </Card>
);
