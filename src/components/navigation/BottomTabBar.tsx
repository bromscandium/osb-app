import { useTranslation } from 'react-i18next';
import { Animated, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icons/Icon';
import { Press } from '@/components/ui/Press';
import { Text } from '@/components/ui/Text';
import type { NodeDefinition } from '@/config/hub-config';
import type { Position } from '@/store/tabs';
import { useTheme } from '@/lib/theme';

const ISLAND_LIFT = 34;
const GONE = 180;

interface Props {
  entries: readonly NodeDefinition[];
  active: string;
  away: boolean;
  position: Position | null;
  onPick: (name: string) => void;
}

export const BottomTabBar = ({
  entries,
  active,
  away,
  position,
  onPick,
}: Props) => {
  const { t } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  const share =
    position?.interpolate({
      inputRange: [0, 1],
      outputRange: [0, 1],
      extrapolate: 'clamp',
    }) ?? null;

  const sliding = share
    ? {
        opacity: share,
        transform: [
          {
            translateY: share.interpolate({
              inputRange: [0, 1],
              outputRange: [GONE, 0],
            }),
          },
        ],
      }
    : null;

  return (
    <Animated.View
      pointerEvents="box-none"
      className="absolute inset-x-0 bottom-0 items-center px-4"
      style={[{ paddingBottom: insets.bottom + ISLAND_LIFT }, sliding]}
    >
      <View
        pointerEvents={away ? 'none' : 'auto'}
        className="flex-row items-center rounded-xl border border-border px-1.5 py-1.5"
        style={{ backgroundColor: theme.card }}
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
              className="items-center gap-0.5 rounded-lg px-7 py-1.5"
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
