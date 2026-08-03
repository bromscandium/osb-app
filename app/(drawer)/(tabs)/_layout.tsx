import { Tabs } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icons/icon';
import { TAB_ENTRIES } from '@/features/navigation/tab-items';
import { useTheme } from '@/lib/theme';

const TAB_BAR_HEIGHT = 58;

const TabsLayout = () => {
  const { t } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: theme.background },
        tabBarActiveTintColor: theme.primary,
        tabBarInactiveTintColor: theme.mutedForeground,
        tabBarStyle: {
          backgroundColor: theme.card,
          borderTopColor: theme.border,
          height: TAB_BAR_HEIGHT + insets.bottom,
          paddingBottom: insets.bottom,
        },
      }}
    >
      {TAB_ENTRIES.map((entry) => (
        <Tabs.Screen
          key={entry.name}
          name={entry.name}
          options={{
            title: t(entry.labelKey),
            tabBarIcon: ({ color, size }) => (
              <Icon name={entry.icon} color={color} size={size} />
            ),
          }}
        />
      ))}
    </Tabs>
  );
};

export default TabsLayout;
