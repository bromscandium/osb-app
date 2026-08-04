import { View } from 'react-native';

import { Icon } from '@/components/icons/icon';
import type { IconName } from '@/components/icons/names';
import { Text } from '@/components/ui/text';
import { useTheme } from '@/lib/theme';

interface Props {
  icon: IconName;
  title: string;
  hint?: string;
  children?: React.ReactNode;
}

export const EmptyState = ({ icon, title, hint, children }: Props) => {
  const theme = useTheme();

  return (
    <View className="flex-1 items-center justify-center gap-4 px-6">
      <View className="h-20 w-20 items-center justify-center rounded-full bg-muted">
        <Icon
          name={icon}
          size={36}
          color={theme.mutedForeground}
          strokeWidth={1.5}
        />
      </View>

      {/* The width is set, not merely capped: centring text inside a box that
          sizes itself to its content has nothing to centre against. */}
      <View className="w-full max-w-sm gap-2">
        <Text variant="heading" className="w-full text-center">
          {title}
        </Text>
        {hint ? (
          <Text variant="caption" className="w-full text-center">
            {hint}
          </Text>
        ) : null}
      </View>

      {children}
    </View>
  );
};
