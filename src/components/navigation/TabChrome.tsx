import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, View } from 'react-native';
import Reanimated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { FolderChips } from '@/components/navigation/FolderChips';
import { ASSISTANT_NODE, HOME_NODE, SETTINGS_NODE } from '@/config/hub-config';
import { LAYOUT } from '@/config/spacing';
import { DASHBOARD_TITLE_KEY } from '@/config/tab-config';
import { Text } from '@/components/ui/Text';
import type { TranslationKey } from '@/lib/i18n/keys';
import { useChromeStore } from '@/store/chrome';
import { useTabsStore, type Position } from '@/store/tabs';

const SETTLE = 220;
const EASE = Easing.bezier(0.32, 0.72, 0, 1);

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
  const onFolder = folders.includes(here);
  const last = folders.length;

  const [span, setSpan] = useState(0);
  const tall = useSharedValue(0);
  const open = useSharedValue(onFolder ? 1 : 0);

  useEffect(() => {
    open.value = withTiming(onFolder ? 1 : 0, {
      duration: SETTLE,
      easing: EASE,
    });
  }, [onFolder, open]);

  useEffect(() => {
    if (span === 0) return;

    tall.value =
      tall.value === 0
        ? span
        : withTiming(span, { duration: SETTLE, easing: EASE });
  }, [span, tall]);

  const box = useAnimatedStyle(
    () => (span === 0 ? {} : { height: tall.value * open.value }),
    [span],
  );

  useEffect(() => {
    useTabsStore.getState().report(here, navigation.jumpTo, position);
  }, [here, navigation, position]);

  const shareOf = (at: number, until: number) =>
    position.interpolate({
      inputRange: [at - 1, at, until, until + 1],
      outputRange: [0, 1, 1, 0],
      extrapolate: 'clamp',
    });

  const folderShare = shareOf(1, last);

  const titles = [
    { node: ASSISTANT_NODE, share: shareOf(0, 0) },
    { node: HOME_NODE, share: folderShare },
    { node: SETTINGS_NODE, share: shareOf(last + 1, last + 1) },
  ];

  const stacked = (
    key: string,
    flow: boolean,
    node: React.ReactNode,
    share: unknown,
    pin: 'left' | 'right',
  ) => (
    <Animated.View
      key={key}
      pointerEvents={flow ? 'box-none' : 'none'}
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
      {node}
    </Animated.View>
  );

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

  return (
    <View className="bg-background" style={{ paddingTop: insets.top }}>
      <ScreenHeader
        action={
          <View className="items-end justify-center">
            {actions.map((one, at) =>
              stacked(one.key, at === 0, one.node, one.share, 'right'),
            )}
          </View>
        }
        titleSlot={
          <View className="justify-center">
            {titles.map((one, at) =>
              stacked(
                one.node,
                at === 1,
                <Text variant="title" numberOfLines={1}>
                  {t(TITLES[one.node] ?? DASHBOARD_TITLE_KEY)}
                </Text>,
                one.share,
                'left',
              ),
            )}
          </View>
        }
      />

      <Reanimated.View style={box} className="overflow-hidden">
        <View
          onLayout={(event) => {
            const measured = event.nativeEvent.layout.height;

            if (measured > 0) setSpan(measured);
          }}
        >
          <Animated.View
            style={{ opacity: folderShare }}
            className={`gap-3 border-b border-border pb-3 ${LAYOUT.screenX}`}
          >
            <FolderChips
              folders={folders}
              active={here}
              onPick={(name) => navigation.jumpTo(name)}
            />

            <View>
              {folders.map((name, at) =>
                stacked(
                  name,
                  name === here,
                  <View className="gap-3">
                    {parts[name]?.above}
                    {parts[name]?.below}
                  </View>,
                  shareOf(at + 1, at + 1),
                  'left',
                ),
              )}
            </View>
          </Animated.View>
        </View>
      </Reanimated.View>
    </View>
  );
};
