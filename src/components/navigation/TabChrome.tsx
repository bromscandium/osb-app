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

const SETTLE = { duration: 220, easing: Easing.bezier(0.32, 0.72, 0, 1) };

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

  const [head, setHead] = useState(0);
  const [spans, setSpans] = useState<Record<string, number>>({});

  const wanted = onFolder ? head + (spans[here] ?? 0) : 0;

  const tall = useSharedValue(0);

  useEffect(() => {
    tall.value = tall.value === 0 ? wanted : withTiming(wanted, SETTLE);
  }, [wanted, tall]);

  const box = useAnimatedStyle(() =>
    head === 0 ? {} : { height: tall.value },
  );

  const partsBox = useAnimatedStyle(() =>
    head === 0 ? {} : { height: Math.max(0, tall.value - head) },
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

  const stacked = (
    key: string,
    flow: boolean,
    node: React.ReactNode,
    share: unknown,
    pin: 'left' | 'right',
    live = false,
  ) => (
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
          <View className="items-end justify-center">
            {actions.map((one, at) =>
              stacked(
                one.key,
                at === 0,
                one.node,
                one.share,
                'right',
                one.key === here,
              ),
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
        <Animated.View
          style={{ opacity: folderShare }}
          className="border-b border-border"
        >
          <View
            onLayout={(event) => {
              const measured = event.nativeEvent.layout.height;

              if (measured > 0) setHead(measured);
            }}
            className={`pb-3 ${LAYOUT.screenX}`}
          >
            <FolderChips
              folders={folders}
              active={here}
              position={position}
              onPick={(name) => navigation.jumpTo(name)}
            />
          </View>

          <Reanimated.View style={partsBox} className="overflow-hidden">
            {folders.map((name, at) => (
              <Animated.View
                key={name}
                pointerEvents="box-none"
                style={[
                  { opacity: shareOf(at + 1, at + 1) },
                  { position: 'absolute', left: 0, right: 0, top: 0 },
                ]}
              >
                <View
                  pointerEvents={name === here ? 'box-none' : 'none'}
                  onLayout={(event) => {
                    const measured = event.nativeEvent.layout.height;

                    setSpans((held) =>
                      held[name] === measured
                        ? held
                        : { ...held, [name]: measured },
                    );
                  }}
                  className={`gap-3 pb-3 ${LAYOUT.screenX}`}
                >
                  {parts[name]?.above}
                  {parts[name]?.below}
                </View>
              </Animated.View>
            ))}
          </Reanimated.View>
        </Animated.View>
      </Reanimated.View>
    </View>
  );
};
