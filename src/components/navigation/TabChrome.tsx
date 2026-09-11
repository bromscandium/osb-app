import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { BottomTabBar } from '@/components/navigation/BottomTabBar';
import { FolderChips } from '@/components/navigation/FolderChips';
import {
  ASSISTANT_NODE,
  HOME_NODE,
  NODES,
  SETTINGS_NODE,
} from '@/config/hub-config';
import { DASHBOARD_TITLE_KEY } from '@/config/tab-config';
import { useChromeStore } from '@/store/chrome';

interface Props {
  folders: readonly string[];
  state: { routeNames: string[]; index: number };
  navigation: { jumpTo: (name: string) => void };
}

export const TabChrome = ({ folders, state, navigation }: Props) => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();

  const action = useChromeStore((store) => store.action);
  const above = useChromeStore((store) => store.above);
  const below = useChromeStore((store) => store.below);

  const here = state.routeNames[state.index] ?? HOME_NODE;
  const onFolder = folders.includes(here);

  const node = onFolder
    ? HOME_NODE
    : here === ASSISTANT_NODE
      ? ASSISTANT_NODE
      : SETTINGS_NODE;

  const pick = (name: string) => {
    if (name === HOME_NODE) {
      navigation.jumpTo(folders[0] ?? 'index');

      return;
    }

    navigation.jumpTo(name);
  };

  return (
    <>
      {onFolder ? (
        <View className="bg-background" style={{ paddingTop: insets.top }}>
          <ScreenHeader
            title={t(DASHBOARD_TITLE_KEY)}
            action={action}
            below={
              <View className="gap-3">
                {above}
                <FolderChips
                  folders={folders}
                  active={here}
                  onPick={(name) => navigation.jumpTo(name)}
                />
                {below}
              </View>
            }
          />
        </View>
      ) : null}

      <BottomTabBar
        entries={NODES}
        active={node}
        hidden={here === ASSISTANT_NODE}
        onPick={pick}
      />
    </>
  );
};
