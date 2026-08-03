import { View } from 'react-native';

import { Icon } from '@/components/icons/icon';
import type { IconName } from '@/components/icons/names';
import { Text } from '@/components/ui/text';
import { useTheme } from '@/lib/theme';

interface Props {
  icon: IconName;
  title: string;
  hint?: string;
}

export const EmptyState = ({ icon, title, hint }: Props) => {
  const theme = useTheme();

  return (
    <View className="flex-1 items-center justify-center gap-3 px-8">
      <Icon
        name={icon}
        size={40}
        color={theme.mutedForeground}
        strokeWidth={1.5}
      />
      <Text variant="heading" className="w-full text-center">
        {title}
      </Text>
      {hint ? (
        <Text variant="caption" className="w-full text-center">
          {hint}
        </Text>
      ) : null}
    </View>
  );
};
