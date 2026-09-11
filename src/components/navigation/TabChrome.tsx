import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { FolderChips } from '@/components/navigation/FolderChips';
import { DASHBOARD_TITLE_KEY } from '@/config/tab-config';
import { useChromeStore } from '@/store/chrome';
import { useTabsStore } from '@/store/tabs';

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

  const here = state.routeNames[state.index] ?? '';

  useEffect(() => {
    useTabsStore.getState().report(here, navigation.jumpTo);
  }, [here, navigation]);

  if (!folders.includes(here)) return null;

  return (
    <View className="bg-background" style={{ paddingTop: insets.top }}>
      <ScreenHeader
        title={t(DASHBOARD_TITLE_KEY)}
        action={action}
        below={
          <View className="gap-3">
            <FolderChips
              folders={folders}
              active={here}
              onPick={(name) => navigation.jumpTo(name)}
            />
            {above}
            {below}
          </View>
        }
      />
    </View>
  );
};
