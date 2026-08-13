import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Segmented } from '@/components/choice/Segmented';
import { DrawerScreen } from '@/components/layout/DrawerScreen';
import { Stack } from '@/components/layout/Stack';
import { BackupsPanel } from '@/features/data/components/BackupsPanel';
import { FolderSection } from '@/features/data/components/FolderSection';
import { TransferPanel } from '@/features/data/components/TransferPanel';
import { useEdgeSwipeOnly } from '@/hooks/useDrawerSwipe';

const views = ['backups', 'transfer'] as const;
type DataView = (typeof views)[number];

const DataScreen = () => {
  useEdgeSwipeOnly();

  const { t } = useTranslation();
  const [view, setView] = useState<DataView>('backups');

  return (
    <DrawerScreen scroll title={t('data.title')}>
      <Stack>
        <Segmented
          value={view}
          onChange={setView}
          options={views.map((value) => ({
            value,
            label: t(`data.view.${value}`),
          }))}
        />

        {view === 'backups' ? (
          <>
            <BackupsPanel />
            <FolderSection />
          </>
        ) : (
          <TransferPanel />
        )}
      </Stack>
    </DrawerScreen>
  );
};

export default DataScreen;
