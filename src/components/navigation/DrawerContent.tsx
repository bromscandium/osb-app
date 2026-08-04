import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import * as Linking from 'expo-linking';

import { Icon } from '@/components/icons/icon';
import { Text } from '@/components/ui/text';
import { DRAWER_GROUPS } from '@/features/navigation/drawer-items';
import { AUTHOR, REPOSITORY_BRANCH_URL } from '@/lib/project';
import { useTheme } from '@/lib/theme';
import { cn } from '@/lib/utils';

interface Props {
  state: { routeNames: string[]; index: number };
  navigation: { navigate: (name: string) => void };
}

export const DrawerContent = ({ state, navigation }: Props) => {
  const { t } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const activeName = state.routeNames[state.index];

  return (
    <ScrollView
      className="flex-1 bg-card"
      contentContainerStyle={{
        paddingTop: insets.top + 8,
        paddingBottom: insets.bottom + 24,
      }}
    >
      <View className="mb-4 gap-1 px-4">
        <Text variant="title">{t('common.appName')}</Text>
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
                onPress={() => navigation.navigate(entry.name)}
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
        accessibilityLabel={REPOSITORY_BRANCH_URL}
        onPress={() => void Linking.openURL(REPOSITORY_BRANCH_URL)}
        className="mx-2 mt-4 border-t border-border px-3 pt-4 active:opacity-70"
      >
        <Text variant="caption">{t('about.madeBy', { author: AUTHOR })}</Text>
        <Text variant="caption" tone="primary">
          {REPOSITORY_BRANCH_URL.replace('https://', '')}
        </Text>
      </Pressable>
    </ScrollView>
  );
};
