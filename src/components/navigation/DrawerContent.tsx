import { memo, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import * as Linking from 'expo-linking';
import { usePathname, useRouter } from 'expo-router';
import { useDrawerStatus } from 'expo-router/drawer';

import { OsbLogo } from '@/components/brand/OsbLogo';
import { BrandMark } from '@/components/navigation/BrandMark';
import { Icon } from '@/components/icons/Icon';
import { Text } from '@/components/ui/Text';
import { DRAWER_GROUPS } from '@/config/drawer-items';
import { AUTHOR, AUTHOR_URL } from '@/config/project';
import {
  useBackBehaviour,
  type BackNavigation,
} from '@/features/navigation/hooks/useBackBehaviour';
import { SPACE, LAYOUT } from '@/config/spacing';
import { TAB_BAR_CONTENT_HEIGHT } from '@/config/layout';
import { useTheme } from '@/lib/theme';
import { useNavigationStore } from '@/store/navigation';
import { cn } from '@/lib/cn';
import { holdDrawerOpener } from '@/features/navigation/domain/drawer-control';

interface Props {
  navigation: BackNavigation & {
    navigate: (name: string) => void;
    openDrawer?: () => void;
    closeDrawer?: () => void;
  };
}

const DrawerContentView = ({ navigation }: Props) => {
  const { t } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const keepDrawerOpen = useNavigationStore((state) => state.keepDrawerOpen);
  const collapsedGroups = useNavigationStore((state) => state.collapsedGroups);
  const toggleGroup = useNavigationStore((state) => state.toggleGroup);
  const here = usePathname();

  const drawerOpen = useDrawerStatus() === 'open';

  useBackBehaviour(navigation, drawerOpen);

  useEffect(
    () => holdDrawerOpener(() => navigation.openDrawer?.()),
    [navigation],
  );

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      className="flex-1 bg-card"
      contentContainerStyle={{
        flexGrow: 1,
        paddingTop: insets.top + SPACE.screenY,
        paddingBottom: insets.bottom,
      }}
    >
      <View className={`mb-4 gap-1 ${LAYOUT.screenX}`}>
        <View className="flex-row items-center gap-2">
          <BrandMark />
          <Text variant="title">{t('common.appName')}</Text>
        </View>
        <Text variant="caption">{t('common.tagline')}</Text>
      </View>

      {DRAWER_GROUPS.map((group) => {
        const collapsed = collapsedGroups.includes(group.key);

        return (
          <View key={group.key} className="mb-2 mt-3 border-t border-border pt-1">
            {group.titleKey ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t(group.titleKey)}
                accessibilityState={{ expanded: !collapsed }}
                onPress={() => void toggleGroup(group.key)}
                className={`flex-row items-center gap-1 pb-2 pt-3 active:opacity-70 ${LAYOUT.screenX}`}
              >
                <Text
                  variant="label"
                  tone="muted"
                  className="flex-1 uppercase tracking-widest"
                >
                  {t(group.titleKey)}
                </Text>
                <Icon
                  name={collapsed ? 'ChevronDown' : 'ChevronUp'}
                  size={16}
                  strokeWidth={1.75}
                  color={theme.mutedForeground}
                />
              </Pressable>
            ) : null}

            {(collapsed ? [] : group.entries).map((entry) => {
              const active = entry.href ? here === entry.href : here === '/';

              return (
                <Pressable
                  key={entry.name}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => {
                    if (!keepDrawerOpen) navigation.closeDrawer?.();

                    if (entry.href) router.push(entry.href);
                    else navigation.navigate(entry.name);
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
        );
      })}

      <Pressable
        accessibilityRole="link"
        accessibilityLabel={AUTHOR_URL}
        onPress={() => {
          navigation.closeDrawer?.();
          void Linking.openURL(AUTHOR_URL);
        }}
        style={{ height: TAB_BAR_CONTENT_HEIGHT }}
        className="mx-2 mt-auto flex-row items-center border-t border-border px-3 active:opacity-70"
      >
        <View className="flex-row items-center gap-2">
          <OsbLogo width={34} />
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

export const DrawerContent = memo(DrawerContentView);
