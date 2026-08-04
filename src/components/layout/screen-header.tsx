import { View } from 'react-native';

import { Text } from '@/components/ui/text';
import { LAYOUT } from '@/lib/spacing';
import { cn } from '@/lib/utils';

interface Props {
  leading?: React.ReactNode;
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  below?: React.ReactNode;
}

export const ScreenHeader = ({
  leading,
  title,
  subtitle,
  action,
  below,
}: Props) => (
  <View
    className={cn(
      LAYOUT.screenX,
      'mb-4 border-b border-border bg-background pb-5 pt-4',
    )}
  >
    <View className={cn('flex-row items-center', LAYOUT.inlineGap)}>
      {leading}
      <View className="flex-1">
        <Text variant="title" numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? <Text variant="caption">{subtitle}</Text> : null}
      </View>
      {action}
    </View>

    {below ? <View className="pt-4">{below}</View> : null}
  </View>
);
