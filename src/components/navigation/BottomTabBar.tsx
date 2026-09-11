import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icons/Icon';
import { Text } from '@/components/ui/Text';
import { definitionFor } from '@/config/tab-config';
import { tabBarHeight } from '@/config/layout';
import { FONT_SIZES, LINE_HEIGHT_RATIO } from '@/lib/theme/typography';
import { useAppearanceStore } from '@/store/appearance';
import { useTheme } from '@/lib/theme';
import { useNavigationStore } from '@/store/navigation';

interface Props {
  state: { routeNames: string[]; index: number };
  navigation: { jumpTo: (name: string) => void };
}

export const BottomTabBar = ({ state, navigation }: Props) => {
  const { t } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const visibleTabs = useNavigationStore((store) => store.visibleTabs);

  const activeName = state.routeNames[state.index];
  const fontScale = useAppearanceStore((store) => store.fontScale);
  const height = tabBarHeight(
    fontScale,
    FONT_SIZES.caption * LINE_HEIGHT_RATIO,
  );

  return (
    <View
      className="flex-row border-t border-border bg-card"
      style={{
        height: height + insets.bottom,
        paddingBottom: insets.bottom,
      }}
    >
      {visibleTabs.map((name) => {
        const definition = definitionFor(name);
        if (!definition) return null;

        const active = name === activeName;
        const color = active ? theme.primary : theme.mutedForeground;

        return (
          <Pressable
            key={name}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={t(definition.labelKey)}
            onPress={() => navigation.jumpTo(name)}
            android_ripple={{
              color: `${theme.primary}22`,
              borderless: true,
              radius: 40,
            }}
            className="flex-1 items-center gap-1 py-2"
          >
            <Icon
              name={definition.icon}
              size={22}
              color={color}
              strokeWidth={1.9}
            />
            <Text
              variant="caption"
              numberOfLines={1}
              className="w-full px-0.5 text-center"
              style={{ color }}
            >
              {t(definition.labelKey)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
};
