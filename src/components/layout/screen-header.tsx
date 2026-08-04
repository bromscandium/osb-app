import { View } from 'react-native';

import { Text } from '@/components/ui/text';

interface Props {
  leading?: React.ReactNode;
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  below?: React.ReactNode;
}

/**
 * The one page header. It carries its own padding and a bottom border so a
 * screen's title is visibly separated from its content instead of floating
 * above it.
 */
export const ScreenHeader = ({
  leading,
  title,
  subtitle,
  action,
  below,
}: Props) => (
  <View className="mb-2 border-b border-border bg-background px-4 pb-3 pt-4">
    <View className="flex-row items-center gap-2">
      {leading}
      <View className="flex-1">
        <Text variant="title" numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? <Text variant="caption">{subtitle}</Text> : null}
      </View>
      {action}
    </View>

    {below ? <View className="pt-3">{below}</View> : null}
  </View>
);
