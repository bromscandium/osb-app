import { View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { LAYOUT } from '@/config/spacing';
import { cn } from '@/lib/cn';

const HEADER_ROW = 44;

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
      'border-b border-border bg-background pb-5 pt-4',
    )}
  >
    <View
      className={cn('flex-row items-center', LAYOUT.inlineGap)}
      style={{ minHeight: HEADER_ROW }}
    >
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
