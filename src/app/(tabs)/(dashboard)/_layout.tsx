import { TopTabs } from 'expo-router/js-top-tabs';
import { useMemo } from 'react';

import { ALL_TAB_NAMES } from '@/config/tab-config';
import { useTheme } from '@/lib/theme';
import { useNavigationStore } from '@/store/navigation';

const FoldersLayout = () => {
  const theme = useTheme();
  const visibleTabs = useNavigationStore((state) => state.visibleTabs);

  const ordered = useMemo(
    () => visibleTabs.filter((name) => ALL_TAB_NAMES.includes(name)),
    [visibleTabs],
  );

  return (
    <TopTabs
      tabBar={() => null}
      screenOptions={{
        sceneStyle: { backgroundColor: theme.background },
        swipeEnabled: true,
        lazy: true,
      }}
    >
      {ordered.map((name) => (
        <TopTabs.Screen key={name} name={name} />
      ))}
    </TopTabs>
  );
};

export default FoldersLayout;
