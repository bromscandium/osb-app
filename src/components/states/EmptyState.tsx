import { View } from 'react-native';

import { Icon } from '@/components/icons/Icon';
import type { IconName } from '@/components/icons/names';
import { Text } from '@/components/ui/Text';
import { useSquare } from '@/hooks/useSquare';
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
  const square = useSquare();

  return (
    <View
      className={`grow items-center justify-center ${LAYOUT.sectionGap} ${LAYOUT.screenX}`}
    >
      <View
        className="items-center justify-center rounded-full bg-muted"
        style={square(80)}
      >
        <Icon
          name={icon}
          size={36}
          color={theme.mutedForeground}
          strokeWidth={1.5}
        />
      </View>

      <View className="w-full gap-2">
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
