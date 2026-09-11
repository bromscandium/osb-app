import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  LinearTransition,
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
import type { TranslationKey } from '@/lib/i18n/keys';
import { useChromeStore } from '@/store/chrome';
import { useTabsStore } from '@/store/tabs';

const EASE = Easing.bezier(0.32, 0.72, 0, 1);
const SETTLE = { duration: 220, easing: EASE };
const APPEAR = 160;
const VANISH = 120;

interface Props {
  folders: readonly string[];
  state: { routeNames: string[]; index: number };
  navigation: { jumpTo: (name: string) => void };
}

const titleFor = (node: string): TranslationKey => {
  if (node === HOME_NODE) return DASHBOARD_TITLE_KEY;

  return node === ASSISTANT_NODE ? 'settings.ai' : 'settings.title';
};

export const TabChrome = ({ folders, state, navigation }: Props) => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();

  const action = useChromeStore((store) => store.action);
  const above = useChromeStore((store) => store.above);
  const below = useChromeStore((store) => store.below);

  const here = state.routeNames[state.index] ?? '';
  const onFolder = folders.includes(here);

  const node = onFolder
    ? HOME_NODE
    : here === ASSISTANT_NODE
      ? ASSISTANT_NODE
      : SETTINGS_NODE;

  const shown = useSharedValue(1);

  useEffect(() => {
    useTabsStore.getState().report(here, navigation.jumpTo);
  }, [here, navigation]);

  useEffect(() => {
    shown.value = 0;
    shown.value = withTiming(1, SETTLE);
  }, [shown, node]);

  const fading = useAnimatedStyle(() => ({ opacity: shown.value }));

  return (
    <Animated.View
      layout={LinearTransition.duration(SETTLE.duration).easing(EASE)}
      className="bg-background"
      style={{ paddingTop: insets.top }}
    >
      <Animated.View style={fading}>
        <ScreenHeader title={t(titleFor(node))} action={action} />
      </Animated.View>

      {onFolder ? (
        <Animated.View
          entering={FadeIn.duration(APPEAR)}
          exiting={FadeOut.duration(VANISH)}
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
      ) : (
        <View />
      )}
    </Animated.View>
  );
};
