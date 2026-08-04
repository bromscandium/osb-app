import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import * as Linking from 'expo-linking';
import { useRouter } from 'expo-router';

import { AuthorMark } from '@/components/navigation/AuthorMark';
import { BrandMark } from '@/components/navigation/BrandMark';
import { Icon } from '@/components/icons/icon';
import { Text } from '@/components/ui/text';
import { DRAWER_GROUPS } from '@/features/navigation/drawer-items';
import { AUTHOR, AUTHOR_URL } from '@/lib/project';
import { SPACE } from '@/lib/spacing';
import { TAB_BAR_CONTENT_HEIGHT } from '@/lib/layout';
import { useTheme } from '@/lib/theme';
import { usePreferencesStore } from '@/store/preferences';
import { cn } from '@/lib/utils';

interface Props {
  state: { routeNames: string[]; index: number };
  navigation: {
    navigate: (name: string) => void;
    closeDrawer?: () => void;
    openDrawer?: () => void;
  };
}

export const DrawerContent = ({ state, navigation }: Props) => {
  const { t } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const keepDrawerOpen = usePreferencesStore((state) => state.keepDrawerOpen);
  const activeName = state.routeNames[state.index];

  return (
    <ScrollView
      className="flex-1 bg-card"
      contentContainerStyle={{
        flexGrow: 1,
        paddingTop: insets.top + SPACE.screenY,
        paddingBottom: insets.bottom + 16,
      }}
    >
      <View className="mb-4 gap-1 px-4">
        <View className="flex-row items-center gap-2">
          <BrandMark />
          <Text variant="title">{t('common.appName')}</Text>
        </View>
        <Text variant="caption">{t('common.tagline')}</Text>
      </View>

      {DRAWER_GROUPS.map((group) => (
        <View key={group.key} className="mb-2">
          {group.titleKey ? (
            <Text variant="caption" className="px-4 pb-1 pt-3">
              {t(group.titleKey)}
            </Text>
          ) : null}

          {group.entries.map((entry) => {
            const active = entry.name === activeName;

            return (
              <Pressable
                key={entry.name}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => {
                  if (entry.href) {
                    router.push(
                      entry.href as Parameters<typeof router.push>[0],
                    );
                  } else {
                    navigation.navigate(entry.name);
                  }

                  if (keepDrawerOpen) {
                    requestAnimationFrame(() => navigation.openDrawer?.());
                  }
                }}
                className={cn(
                  'mx-2 flex-row items-center gap-3 rounded-lg px-3 py-3 active:opacity-70',
                  active && 'bg-secondary',
                )}
              >
                <Icon
                  name={entry.icon}
                  size={20}
                  strokeWidth={1.75}
                  color={active ? theme.primary : theme.mutedForeground}
                />
                <Text
                  className="flex-1"
                  numberOfLines={1}
                  tone={active ? 'primary' : 'default'}
                >
                  {t(entry.labelKey)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ))}

      <Pressable
        accessibilityRole="link"
        accessibilityLabel={AUTHOR_URL}
        onPress={() => void Linking.openURL(AUTHOR_URL)}
        style={{ height: TAB_BAR_CONTENT_HEIGHT }}
        className="mx-2 mt-auto flex-row items-center border-t border-border px-3 active:opacity-70"
      >
        <View className="flex-row items-center gap-2">
          <AuthorMark size={22} />
          <Text variant="caption">
            {t('about.madeByPrefix')}
            <Text variant="caption" tone="primary">
              {AUTHOR}
            </Text>
          </Text>
        </View>
      </Pressable>
    </ScrollView>
  );
};
