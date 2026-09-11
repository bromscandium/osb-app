import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icons/Icon';
import { Press } from '@/components/ui/Press';
import { Text } from '@/components/ui/Text';
import type { NodeDefinition } from '@/config/hub-config';
import { useTheme } from '@/lib/theme';

const AWAY = 160;
const SLIDE = {
  duration: 340,
  easing: Easing.bezier(0.32, 0.72, 0, 1),
};

interface Props {
  entries: readonly NodeDefinition[];
  active: string;
  hidden: boolean;
  onPick: (name: string) => void;
}

export const BottomTabBar = ({ entries, active, hidden, onPick }: Props) => {
  const { t } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const away = useSharedValue(0);

  useEffect(() => {
    away.value = withTiming(hidden ? AWAY : 0, SLIDE);
  }, [away, hidden]);

  const sliding = useAnimatedStyle(() => ({
    transform: [{ translateY: away.value }],
    opacity: 1 - away.value / AWAY,
  }));

  return (
    <Animated.View
      pointerEvents={hidden ? 'none' : 'box-none'}
      className="absolute inset-x-0 bottom-0 items-center px-4"
      style={[{ paddingBottom: insets.bottom + 22 }, sliding]}
    >
      <View
        className="flex-row items-center rounded-3xl border border-border px-1.5 py-1.5"
        style={{
          backgroundColor: theme.card,
          shadowColor: '#000000',
          shadowOpacity: 0.3,
          shadowRadius: 18,
          shadowOffset: { width: 0, height: 6 },
          elevation: 12,
        }}
      >
        {entries.map((entry) => {
          const chosen = entry.name === active;
          const color = chosen ? theme.primary : theme.mutedForeground;

          return (
            <Press
              key={entry.name}
              accessibilityRole="tab"
              accessibilityState={{ selected: chosen }}
              accessibilityLabel={t(entry.labelKey)}
              onPress={() => onPick(entry.name)}
              className="items-center gap-0.5 rounded-2xl px-4 py-1.5"
              style={
                chosen ? { backgroundColor: `${theme.primary}1F` } : undefined
              }
            >
              <Icon
                name={entry.icon}
                size={20}
                color={color}
                strokeWidth={chosen ? 2.2 : 1.8}
              />
              <Text
                variant="caption"
                numberOfLines={1}
                className="text-center"
                style={{ color, fontSize: 10 }}
              >
                {t(entry.labelKey)}
              </Text>
            </Press>
          );
        })}
      </View>
    </Animated.View>
  );
};
