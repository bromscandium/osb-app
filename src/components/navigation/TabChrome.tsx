import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { ASSISTANT_NODE, HOME_NODE, SETTINGS_NODE } from '@/config/hub-config';
import { DASHBOARD_TITLE_KEY } from '@/config/tab-config';
import { Text } from '@/components/ui/Text';
import type { TranslationKey } from '@/lib/i18n/keys';
import { useChromeStore } from '@/store/chrome';
import { useTabsStore, type Position } from '@/store/tabs';

interface Props {
  folders: readonly string[];
  state: { routeNames: string[]; index: number };
  navigation: { jumpTo: (name: string) => void };
  position: Position;
}

const TITLES: Record<string, TranslationKey> = {
  [ASSISTANT_NODE]: 'settings.ai',
  [HOME_NODE]: DASHBOARD_TITLE_KEY,
  [SETTINGS_NODE]: 'settings.title',
};

export const TabChrome = ({ folders, state, navigation, position }: Props) => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();

  const parts = useChromeStore((store) => store.parts);

  const here = state.routeNames[state.index] ?? '';
  const last = folders.length;

  useEffect(() => {
    useTabsStore.getState().report(here, navigation.jumpTo, position);
  }, [here, navigation, position]);

  const shareOf = (at: number, until: number) =>
    position.interpolate({
      inputRange: [at - 1, at, until, until + 1],
      outputRange: [0, 1, 1, 0],
      extrapolate: 'clamp',
    });

  const titles = [
    { node: ASSISTANT_NODE, share: shareOf(0, 0) },
    { node: HOME_NODE, share: shareOf(1, last) },
    { node: SETTINGS_NODE, share: shareOf(last + 1, last + 1) },
  ];

  const actions = [
    ...folders.map((name, at) => ({
      key: name,
      node: parts[name]?.action ?? null,
      share: shareOf(at + 1, at + 1),
    })),
    {
      key: ASSISTANT_NODE,
      node: parts[ASSISTANT_NODE]?.action ?? null,
      share: shareOf(0, 0),
    },
  ];

  const stacked = ({
    key,
    flow,
    node,
    share,
    pin,
    live = false,
  }: {
    key: string;
    flow: boolean;
    node: React.ReactNode;
    share: unknown;
    pin: 'left' | 'right';
    live?: boolean;
  }) => (
    <Animated.View
      key={key}
      pointerEvents="box-none"
      style={[
        { opacity: share as never },
        flow
          ? null
          : {
              position: 'absolute',
              top: 0,
              bottom: 0,
              justifyContent: 'center',
              ...(pin === 'right' ? { right: 0 } : { left: 0 }),
            },
      ]}
    >
      <View pointerEvents={live ? 'box-none' : 'none'}>{node}</View>
    </Animated.View>
  );

  return (
    <View className="bg-background" style={{ paddingTop: insets.top }}>
      <ScreenHeader
        action={
          <View className="items-end justify-center" style={{ minHeight: 44 }}>
            {actions.map((one, at) =>
              stacked({
                key: one.key,
                flow: at === 0,
                node: one.node,
                share: one.share,
                pin: 'right',
                live: one.key === here,
              }),
            )}
          </View>
        }
        titleSlot={
          <View className="justify-center">
            {titles.map((one, at) =>
              stacked({
                key: one.node,
                flow: at === 1,
                node: (
                  <Text variant="title" numberOfLines={1}>
                    {t(
                      one.node === HOME_NODE && folders.length < 2
                        ? 'tabs.transactions'
                        : (TITLES[one.node] ?? DASHBOARD_TITLE_KEY),
                    )}
                  </Text>
                ),
                share: one.share,
                pin: 'left',
              }),
            )}
          </View>
        }
      />
    </View>
  );
};
