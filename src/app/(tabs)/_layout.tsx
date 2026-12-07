import { router } from 'expo-router';
import { TopTabs } from 'expo-router/js-top-tabs';
import type { MaterialTopTabBarProps } from 'expo-router/js-top-tabs';
import { useEffect, useMemo, useState } from 'react';
import { Platform, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BottomSpaceProvider } from '@/components/navigation/BottomSpace';
import { BottomTabBar } from '@/components/navigation/BottomTabBar';
import { FolderStrip } from '@/components/navigation/FolderStrip';
import { NativeTabShell } from '@/components/navigation/NativeTabShell';
import { TabChrome } from '@/components/navigation/TabChrome';
import { ISLAND_GAP, tabBarHeight } from '@/config/layout';
import {
  ASSISTANT_NODE,
  HOME_NODE,
  nodesFor,
  SETTINGS_NODE,
} from '@/config/hub-config';
import { ALL_TAB_NAMES } from '@/config/tab-config';
import {
  useNodeBack,
  type NodeNavigation,
  type NodeState,
} from '@/features/navigation/hooks/useNodeBack';
import { useDailyRates } from '@/features/rates/hooks/useDailyRates';
import { useDueRecurrences } from '@/features/recurring/hooks/useDueRecurrences';
import { FONT_SIZES, LINE_HEIGHT_RATIO } from '@/lib/theme/typography';
import { useUiScale } from '@/hooks/useSquare';
import { useTheme } from '@/lib/theme';
import { useShownOnceLaidOut } from '@/hooks/useShownOnceLaidOut';
import { warmQueries } from '@/lib/warm-queries';
import { warmRoutes } from '@/lib/warm-routes';
import { useNavigationStore } from '@/store/navigation';
import { useTabsStore, type Position } from '@/store/tabs';

export const unstable_settings = { initialRouteName: 'index' };

interface ChromeProps {
  folders: readonly string[];
  state: MaterialTopTabBarProps['state'];
  navigateToTab: MaterialTopTabBarProps['navigateToTab'];
  position: Position;
  onHeight: (height: number) => void;
}

const Chrome = ({
  folders,
  state: tabs,
  navigateToTab,
  position,
  onHeight,
}: ChromeProps) => {
  const state = useMemo<NodeState>(
    () => ({
      routeNames: tabs.routes.map((route) => route.name),
      index: tabs.index,
    }),
    [tabs],
  );

  const navigation = useMemo<NodeNavigation>(
    () => ({
      jumpTo: (name) => {
        const route = tabs.routes.find((each) => each.name === name);
        if (route) navigateToTab(route.key);
      },
    }),
    [tabs.routes, navigateToTab],
  );

  useNodeBack(state, navigation, folders);

  return (
    <View onLayout={(event) => onHeight(event.nativeEvent.layout.height)}>
      <TabChrome
        folders={folders}
        state={state}
        navigation={navigation}
        position={position}
      />
    </View>
  );
};

const Island = ({ folders }: { folders: readonly string[] }) => {
  const here = useTabsStore((state) => state.here);
  const jumpTo = useTabsStore((state) => state.jumpTo);

  const node = folders.includes(here)
    ? HOME_NODE
    : here === ASSISTANT_NODE
      ? ASSISTANT_NODE
      : SETTINGS_NODE;

  return (
    <BottomTabBar
      entries={nodesFor(folders)}
      active={node}
      away={here === ASSISTANT_NODE}
      onPick={(name) =>
        jumpTo(name === HOME_NODE ? (folders[0] ?? 'index') : name)
      }
    />
  );
};

let started = false;

const TabsLayout = () => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const uiScale = useUiScale();
  const [top, setTop] = useState(0);
  const visibleTabs = useNavigationStore((state) => state.visibleTabs);
  const showIsland = useNavigationStore((state) => state.showIsland);

  useDailyRates(true);
  useDueRecurrences();

  useEffect(warmRoutes, []);
  useEffect(warmQueries, []);

  const startNode = useNavigationStore((state) => state.startNode);
  const hydrated = useNavigationStore((state) => state.hydrated);

  useEffect(() => {
    if (started || !hydrated) return;

    started = true;

    if (startNode === 'assistant') {
      if (Platform.OS === 'ios') router.replace('/(tabs)/assistant');
      else useTabsStore.getState().jumpTo(ASSISTANT_NODE);
    }
  }, [hydrated, startNode]);

  const folders = useMemo(
    () => visibleTabs.filter((name) => ALL_TAB_NAMES.includes(name)),
    [visibleTabs],
  );

  const order = useMemo(
    () => [ASSISTANT_NODE, ...folders, SETTINGS_NODE],
    [folders],
  );

  const shown = useShownOnceLaidOut();

  const hidden = useMemo(
    () => ALL_TAB_NAMES.filter((name) => !folders.includes(name)),
    [folders],
  );

  if (Platform.OS === 'ios') {
    return <NativeTabShell folders={folders} showIsland={showIsland} />;
  }

  return (
    <BottomSpaceProvider
      extra={
        showIsland
          ? tabBarHeight(uiScale, FONT_SIZES.caption * LINE_HEIGHT_RATIO) +
            insets.bottom +
            ISLAND_GAP
          : insets.bottom
      }
    >
      <View
        className="flex-1"
        style={{ opacity: folders.length > 1 && !shown ? 0 : 1 }}
      >
        <TopTabs
          tabBarPosition="top"
          backBehavior="none"
          tabBar={(props: MaterialTopTabBarProps) => (
            <Chrome folders={folders} onHeight={setTop} {...props} />
          )}
          screenOptions={{
            sceneStyle: { backgroundColor: theme.background },
            swipeEnabled: true,
            lazy: false,
          }}
        >
          {order.map((name) => (
            <TopTabs.Screen key={name} name={name} />
          ))}

          <TopTabs.Protected guard={false}>
            {hidden.map((name) => (
              <TopTabs.Screen key={name} name={name} />
            ))}
          </TopTabs.Protected>
        </TopTabs>

        {top > 0 && folders.length > 1 ? (
          <FolderStrip folders={folders} top={top} />
        ) : null}

        {showIsland ? <Island folders={folders} /> : null}
      </View>
    </BottomSpaceProvider>
  );
};

export default TabsLayout;
