import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Segmented } from '@/components/choice/Segmented';
import { TabPager } from '@/components/choice/TabPager';
import { DrawerScreen } from '@/components/layout/DrawerScreen';
import { ScrollArea } from '@/components/layout/ScrollArea';
import { Stack } from '@/components/layout/Stack';
import { LAYOUT } from '@/config/spacing';
import { BackupsPanel } from '@/features/data/components/BackupsPanel';
import { FolderSection } from '@/features/data/components/FolderSection';
import { RhythmSection } from '@/features/data/components/RhythmSection';
import { TransferPanel } from '@/features/data/components/TransferPanel';

const views = ['backups', 'transfer'] as const;
type DataView = (typeof views)[number];

const DataScreen = () => {
  const { t } = useTranslation();
  const [view, setView] = useState<DataView>('backups');

  return (
    <DrawerScreen
      padded={false}
      title={t('data.title')}
      headerBelow={
        <Segmented
          value={view}
          onChange={setView}
          options={views.map((value) => ({
            value,
            label: t(`data.view.${value}`),
          }))}
        />
      }
    >
      <TabPager
        index={views.indexOf(view)}
        onIndex={(at) => setView(views[at] ?? 'backups')}
      >
        <View className={`flex-1 ${LAYOUT.screen} ${LAYOUT.sectionGap}`}>
          <BackupsPanel />
          <RhythmSection />
          <FolderSection />
        </View>

        <ScrollArea contentContainerClassName={LAYOUT.screen}>
          <Stack>
            <TransferPanel />
          </Stack>
        </ScrollArea>

      </TabPager>
    </DrawerScreen>
  );
};

export default DataScreen;
