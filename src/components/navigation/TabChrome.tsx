import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, View } from 'react-native';
import Reanimated, { Easing, LinearTransition } from 'react-native-reanimated';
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
const RISE = 18;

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

  const action = useChromeStore((store) => store.action);
  const above = useChromeStore((store) => store.above);
  const below = useChromeStore((store) => store.below);

  const here = state.routeNames[state.index] ?? '';
  const onFolder = folders.includes(here);
  const last = folders.length;

  useEffect(() => {
    useTabsStore.getState().report(here, navigation.jumpTo, position);
  }, [here, navigation, position]);

  const folderShare = position.interpolate({
    inputRange: [0, 1, last, last + 1],
    outputRange: [0, 1, 1, 0],
    extrapolate: 'clamp',
  });

  const titleShare = (at: number, until: number) =>
    position.interpolate({
      inputRange: [at - 1, at, until, until + 1],
      outputRange: [0, 1, 1, 0],
      extrapolate: 'clamp',
    });

  const titles = [
    { node: ASSISTANT_NODE, share: titleShare(0, 0) },
    { node: HOME_NODE, share: titleShare(1, last) },
    { node: SETTINGS_NODE, share: titleShare(last + 1, last + 1) },
  ];

  return (
    <Reanimated.View
      layout={LinearTransition.duration(SETTLE).easing(
        Easing.bezier(0.32, 0.72, 0, 1),
      )}
      className="bg-background"
      style={{ paddingTop: insets.top }}
    >
      <ScreenHeader
        action={action}
        titleSlot={
          <View>
            {titles.map((one, at) => (
              <Animated.View
                key={one.node}
                pointerEvents="none"
                style={[
                  { opacity: one.share },
                  at === 0 ? null : { position: 'absolute', inset: 0 },
                ]}
              >
                <Text variant="title" numberOfLines={1}>
                  {t(TITLES[one.node] ?? DASHBOARD_TITLE_KEY)}
                </Text>
              </Animated.View>
            ))}
          </View>
        }
      />

      {onFolder ? (
        <Animated.View
          style={{
            opacity: folderShare,
            transform: [
              {
                translateY: folderShare.interpolate({
                  inputRange: [0, 1],
                  outputRange: [-RISE, 0],
                }),
              },
            ],
          }}
          className={`gap-3 border-b border-border pb-3 ${LAYOUT.screenX}`}
        >
          <FolderChips
            folders={folders}
            active={here}
            onPick={(name) => navigation.jumpTo(name)}
          />
          {above}
          {below}
        </Animated.View>
      ) : null}
    </Reanimated.View>
  );
};
