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
  leading?: React.ReactNode;
  large?: boolean;
  action?: React.ReactNode;
  children: React.ReactNode;
}

export const Section = ({
  title,
  hint,
  footer,
  leading,
  large = false,
  action,
  children,
}: Props) => (
  <Card>
    {title || hint ? (
      <View
        className={cn(
          'flex-row gap-2 pb-4',
          large ? 'items-center' : 'items-start',
        )}
      >
        <View className={cn('flex-1', LAYOUT.inlineGap)}>
          {title ? (
            <View className="flex-row items-center gap-2">
              {leading}

              <Text variant={large ? 'heading' : 'label'} className="flex-1">
                {title}
              </Text>
            </View>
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
