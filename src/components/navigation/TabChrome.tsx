import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, useWindowDimensions, View } from 'react-native';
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
  const { width } = useWindowDimensions();

  const parts = useChromeStore((store) => store.parts);

  const here = state.routeNames[state.index] ?? '';
  const last = folders.length;

  const order = [ASSISTANT_NODE, ...folders, SETTINGS_NODE];

  const [head, setHead] = useState(0);
  const [spans, setSpans] = useState<Record<string, number>>({});

  const heights = order.map(
    (name) => (folders.includes(name) ? head : 0) + (spans[name] ?? 0),
  );

  const stops = order.map((_, at) => at);

  const box =
    order.length > 1
      ? position.interpolate({
          inputRange: stops,
          outputRange: heights,
          extrapolate: 'clamp',
        })
      : heights[0];

  const chipsShift = position.interpolate({
    inputRange: last > 1 ? [0, 1, last, last + 1] : [0, 1, 2],
    outputRange: last > 1 ? [width, 0, 0, -width] : [width, 0, -width],
    extrapolate: 'clamp',
  });

  const barsShift = position.interpolate({
    inputRange: stops,
    outputRange: stops.map((at) => -at * width),
    extrapolate: 'clamp',
  });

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

      <Animated.View style={{ height: box }} className="overflow-hidden">
        <Animated.View
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            transform: [{ translateX: chipsShift }],
          }}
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
        </Animated.View>

        <Animated.View
          pointerEvents="box-none"
          style={{
            position: 'absolute',
            left: 0,
            width: width * order.length,
            flexDirection: 'row',
            top: head,
            transform: [{ translateX: barsShift }],
          }}
        >
          {order.map((name) => (
            <View
              key={name}
              style={{ width }}
              pointerEvents={name === here ? 'box-none' : 'none'}
            >
              <View
                onLayout={(event) => {
                  const measured = event.nativeEvent.layout.height;

                  setSpans((held) =>
                    held[name] === measured
                      ? held
                      : { ...held, [name]: measured },
                  );
                }}
              >
                {parts[name]?.above || parts[name]?.below ? (
                  <ToolBar>
                    {parts[name]?.above}
                    {parts[name]?.below}
                  </ToolBar>
                ) : null}
              </View>
            </View>
          ))}
        </Animated.View>
      </Animated.View>
    </View>
  );
};
