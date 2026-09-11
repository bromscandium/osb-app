import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { FolderChips } from '@/components/navigation/FolderChips';
import { ASSISTANT_NODE } from '@/config/hub-config';
import { LAYOUT } from '@/config/spacing';
import { DASHBOARD_TITLE_KEY } from '@/config/tab-config';
import type { TranslationKey } from '@/lib/i18n/keys';
import { useChromeStore } from '@/store/chrome';
import { useTabsStore } from '@/store/tabs';

interface Props {
  folders: readonly string[];
  state: { routeNames: string[]; index: number };
  navigation: { jumpTo: (name: string) => void };
}

const titleFor = (here: string, onFolder: boolean): TranslationKey => {
  if (onFolder) return DASHBOARD_TITLE_KEY;

  return here === ASSISTANT_NODE ? 'settings.ai' : 'settings.title';
};

export const TabChrome = ({ folders, state, navigation }: Props) => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();

  const action = useChromeStore((store) => store.action);
  const above = useChromeStore((store) => store.above);
  const below = useChromeStore((store) => store.below);

  const here = state.routeNames[state.index] ?? '';
  const onFolder = folders.includes(here);

  useEffect(() => {
    useTabsStore.getState().report(here, navigation.jumpTo);
  }, [here, navigation]);

  return (
    <View className="bg-background" style={{ paddingTop: insets.top }}>
      <ScreenHeader title={t(titleFor(here, onFolder))} action={action} />

      {onFolder ? (
        <View className={`gap-3 border-b border-border pb-3 ${LAYOUT.screenX}`}>
          <FolderChips
            folders={folders}
            active={here}
            onPick={(name) => navigation.jumpTo(name)}
          />
          {above}
          {below}
        </View>
      ) : null}
    </View>
  );
};
