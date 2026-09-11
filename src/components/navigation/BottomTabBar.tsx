import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icons/Icon';
import type { IconName } from '@/components/icons/names';
import { Text } from '@/components/ui/Text';
import { tabBarHeight } from '@/config/layout';
import type { TranslationKey } from '@/lib/i18n/keys';
import { FONT_SIZES, LINE_HEIGHT_RATIO } from '@/lib/theme/typography';
import { useAppearanceStore } from '@/store/appearance';
import { useTheme } from '@/lib/theme';

export interface TabBarEntry {
  name: string;
  labelKey: TranslationKey;
  icon: IconName;
}

interface Props {
  entries: readonly TabBarEntry[];
  state: { routeNames: string[]; index: number };
  navigation: { jumpTo: (name: string) => void };
}

export const BottomTabBar = ({ entries, state, navigation }: Props) => {
  const { t } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();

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
      {entries.map((entry) => {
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
            <Text
              variant="caption"
              numberOfLines={1}
              className="w-full px-0.5 text-center"
              style={{ color }}
            >
              {t(entry.labelKey)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
};
