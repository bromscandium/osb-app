import { View } from 'react-native';
import { Stack } from '@/components/layout/Stack';

import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { LAYOUT } from '@/config/spacing';
import { cn } from '@/lib/cn';

interface Props {
  title?: string;
  hint?: string;
  footer?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}

export const Section = ({ title, hint, footer, action, children }: Props) => (
  <Card>
    {title || hint ? (
      <View className="flex-row items-start gap-2 pb-4">
        <View className={cn('flex-1', LAYOUT.inlineGap)}>
          {title ? (
            <Text variant="label" tone="muted">
              {title}
            </Text>
          ) : null}
          {hint ? <Text variant="caption">{hint}</Text> : null}
        </View>

        {action}
      </View>
    ) : null}

    <Stack gap="field">{children}</Stack>

    {footer ? (
      <View className="pt-4">
        <Text variant="caption">{footer}</Text>
      </View>
    ) : null}
  </Card>
);
