import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Segmented } from '@/components/choice/Segmented';
import { DrawerScreen } from '@/components/layout/DrawerScreen';
import { ScrollArea } from '@/components/layout/ScrollArea';
import { Stack } from '@/components/layout/Stack';
import { LAYOUT } from '@/config/spacing';
import { BackupsPanel } from '@/features/data/components/BackupsPanel';
import { FolderSection } from '@/features/data/components/FolderSection';
import { RhythmSection } from '@/features/data/components/RhythmSection';
import { TransferPanel } from '@/features/data/components/TransferPanel';
import { CloudPanel } from '@/features/cloud/components/CloudPanel';
import { useEdgeSwipeOnly } from '@/hooks/useDrawerSwipe';

const views = ['backups', 'transfer', 'cloud'] as const;
type DataView = (typeof views)[number];

const DataScreen = () => {
  useEdgeSwipeOnly();

  const { t } = useTranslation();
  const [view, setView] = useState<DataView>('backups');

  return (
    <DrawerScreen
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
      {view === 'backups' ? (
        <View className={`flex-1 ${LAYOUT.sectionGap}`}>
          <BackupsPanel />
          <RhythmSection />
          <FolderSection />
        </View>
      ) : (
        <ScrollArea>
          <Stack>
            {view === 'transfer' ? <TransferPanel /> : <CloudPanel />}
          </Stack>
        </ScrollArea>
      )}
    </DrawerScreen>
  );
};

export default DataScreen;
