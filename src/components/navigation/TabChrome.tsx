import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, Easing as RNEasing, View } from 'react-native';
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
import { ToolBar } from '@/components/layout/ToolBar';
import { DASHBOARD_TITLE_KEY } from '@/config/tab-config';
import { Text } from '@/components/ui/Text';
import type { TranslationKey } from '@/lib/i18n/keys';
import { useChromeStore } from '@/store/chrome';
import { useTabsStore, type Position } from '@/store/tabs';

const SETTLE = { duration: 220, easing: Easing.bezier(0.32, 0.72, 0, 1) };
const FADE_MS = 140;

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

  const [showing, setShowing] = useState(here);

  const wanted =
    onFolder && folders.includes(showing) ? head + (spans[showing] ?? 0) : 0;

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

  const fading = useAnimatedStyle(() => ({
    opacity: head === 0 ? 1 : Math.min(1, tall.value / head),
  }));

  const [lit] = useState(() => new Animated.Value(1));

  const alike =
    showing !== here &&
    (parts[showing]?.shape || showing) === (parts[here]?.shape || here);

  useEffect(() => {
    if (showing === here) return;

    const out = Animated.timing(lit, {
      toValue: alike ? 1 : 0,
      duration: alike ? 0 : FADE_MS,
      easing: RNEasing.in(RNEasing.quad),
      useNativeDriver: true,
    });

    out.start(({ finished }) => {
      if (finished) setShowing(here);
    });

    return () => out.stop();
  }, [alike, here, lit, showing]);

  useEffect(() => {
    if (showing !== here) return;

    const back = Animated.timing(lit, {
      toValue: 1,
      duration: FADE_MS,
      easing: RNEasing.out(RNEasing.quad),
      useNativeDriver: true,
    });

    back.start();

    return () => back.stop();
  }, [here, lit, showing]);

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
          <View className="items-end justify-center" style={{ minHeight: 44 }}>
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
        <Reanimated.View style={fading}>
          <View
            onLayout={(event) => {
              const measured = event.nativeEvent.layout.height;

              if (measured > 0) setHead(measured);
            }}
          >
            <View className="border-y border-border">
              <FolderChips
                folders={folders}
                active={here}
                position={position}
                onPick={(name) => navigation.jumpTo(name)}
              />
            </View>
          </View>

          <Reanimated.View style={partsBox} className="overflow-hidden">
            {folders.map((name) => (
              <Animated.View
                key={name}
                pointerEvents="box-none"
                style={[
                  { opacity: name === showing ? lit : 0 },
                  { position: 'absolute', left: 0, right: 0, top: 0 },
                ]}
              >
                <View
                  pointerEvents={
                    name === showing && name === here ? 'box-none' : 'none'
                  }
                  onLayout={(event) => {
                    const measured = event.nativeEvent.layout.height;

                    setSpans((held) =>
                      held[name] === measured
                        ? held
                        : { ...held, [name]: measured },
                    );
                  }}
                >
                  <ToolBar>
                    {parts[name]?.above}
                    {parts[name]?.below}
                  </ToolBar>
                </View>
              </Animated.View>
            ))}
          </Reanimated.View>
        </Reanimated.View>
      </Reanimated.View>
    </View>
  );
};
