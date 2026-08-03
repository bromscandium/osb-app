import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icons/icon';
import { Text } from '@/components/ui/text';
import { TAB_ENTRIES } from '@/features/navigation/tab-items';
import { useTheme } from '@/lib/theme';

interface Props {
  state: { routeNames: string[]; index: number };
  navigation: { jumpTo: (name: string) => void };
}

export const BottomTabBar = ({ state, navigation }: Props) => {
  const { t } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const activeName = state.routeNames[state.index];

  return (
    <View
      className="flex-row border-t border-border bg-card"
      style={{ paddingBottom: insets.bottom }}
    >
      {TAB_ENTRIES.map((entry) => {
        const active = entry.name === activeName;
        const color = active ? theme.primary : theme.mutedForeground;

        return (
          <Pressable
            key={entry.name}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={t(entry.labelKey)}
            onPress={() => navigation.jumpTo(entry.name)}
            android_ripple={{
              color: `${theme.primary}22`,
              borderless: true,
              radius: 40,
            }}
            className="flex-1 items-center gap-1 py-2"
          >
            <Icon name={entry.icon} size={22} color={color} strokeWidth={1.9} />
            <Text variant="caption" style={{ color }}>
              {t(entry.labelKey)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
};
