import { View } from 'react-native';

import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { LAYOUT } from '@/lib/spacing';
import { cn } from '@/lib/utils';

interface Props {
  title?: string;
  hint?: string;
  footer?: string;
  children: React.ReactNode;
}

export const CustomSection = ({ title, hint, footer, children }: Props) => (
  <Card>
    {title || hint ? (
      <View className={cn('pb-4', LAYOUT.inlineGap)}>
        {title ? (
          <Text variant="label" tone="muted">
            {title}
          </Text>
        ) : null}
        {hint ? <Text variant="caption">{hint}</Text> : null}
      </View>
    ) : null}

    <View className={LAYOUT.fieldGap}>{children}</View>

    {footer ? (
      <View className="pt-4">
        <Text variant="caption">{footer}</Text>
      </View>
    ) : null}
  </Card>
);
