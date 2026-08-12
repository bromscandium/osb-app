import { View } from 'react-native';

import { Icon } from '@/components/icons/Icon';
import type { IconName } from '@/components/icons/names';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/lib/theme';
import { LAYOUT } from '@/config/spacing';

interface Props {
  icon: IconName;
  title: string;
  hint?: string;
  children?: React.ReactNode;
}

export const EmptyState = ({ icon, title, hint, children }: Props) => {
  const theme = useTheme();

  return (
    <View
      className={`flex-1 items-center justify-center ${LAYOUT.sectionGap} ${LAYOUT.screenX}`}
    >
      <View className="h-20 w-20 items-center justify-center rounded-full bg-muted">
        <Icon
          name={icon}
          size={36}
          color={theme.mutedForeground}
          strokeWidth={1.5}
        />
      </View>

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
