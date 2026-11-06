import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { SlideTabs } from '@/components/choice/SlideTabs';
import { DrawerScreen } from '@/components/layout/DrawerScreen';
import { ScrollArea } from '@/components/layout/ScrollArea';
import { Stack } from '@/components/layout/Stack';
import { LAYOUT } from '@/config/spacing';
import { BackupsPanel } from '@/features/data/components/BackupsPanel';
import { EraseSection } from '@/features/data/components/EraseSection';
import {
  FOLDER_KEY,
  FolderSection,
} from '@/features/data/components/FolderSection';
import { chosenFolder } from '@/features/data/domain/destination';
import { LoadingState } from '@/components/states/LoadingState';
import { useSettled } from '@/hooks/useSettled';
import { useQuery } from '@tanstack/react-query';
import { RhythmSection } from '@/features/data/components/RhythmSection';
import { SealingSection } from '@/features/data/components/SealingSection';
import { TransferPanel } from '@/features/data/components/TransferPanel';

const views = ['backups', 'transfer'] as const;
type DataView = (typeof views)[number];

const DataScreen = () => {
  const { t } = useTranslation();
  const [view, setView] = useState<DataView>('backups');
  const settled = useSettled();
  const { isPending } = useQuery({
    queryKey: FOLDER_KEY,
    queryFn: chosenFolder,
  });

  if (!settled || isPending) {
    return (
      <DrawerScreen padded={false} title={t('data.title')}>
        <LoadingState />
      </DrawerScreen>
    );
  }

  return (
    <DrawerScreen padded={false} title={t('data.title')}>
      <SlideTabs
        value={view}
        onChange={setView}
        tabs={views.map((value) => ({ value, label: t(`data.view.${value}`) }))}
      >
        <View className={`flex-1 ${LAYOUT.screen} ${LAYOUT.sectionGap}`}>
          <BackupsPanel />
          <View className="-mx-4 border-t border-border px-4 pt-3">
            <FolderSection />
          </View>
        </View>

        <ScrollArea contentContainerClassName={LAYOUT.screen}>
          <Stack>
            <TransferPanel />
            <SealingSection />
            <RhythmSection />
            <EraseSection />
          </Stack>
        </ScrollArea>
      </SlideTabs>
    </DrawerScreen>
  );
};

export default DataScreen;
