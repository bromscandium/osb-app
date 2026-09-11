import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icons/Icon';
import type { IconName } from '@/components/icons/names';
import { Text } from '@/components/ui/Text';
import type { TranslationKey } from '@/lib/i18n/keys';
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

  return (
    <View
      pointerEvents="box-none"
      className="absolute inset-x-0 bottom-0 items-center px-4"
      style={{ paddingBottom: insets.bottom + 22 }}
    >
      <View
        className="flex-row items-center rounded-full border border-border px-1.5 py-1.5"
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
                radius: 34,
              }}
              className="items-center gap-0.5 rounded-full px-4 py-1.5"
              style={
                active ? { backgroundColor: `${theme.primary}1F` } : undefined
              }
            >
              <Icon
                name={entry.icon}
                size={20}
                color={color}
                strokeWidth={active ? 2.2 : 1.8}
              />
              <Text
                variant="caption"
                numberOfLines={1}
                className="text-center"
                style={{ color, fontSize: 10 }}
              >
                {t(entry.labelKey)}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};
