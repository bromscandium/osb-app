import { useTranslation } from 'react-i18next';

import { DrawerScreen } from '@/components/layout/DrawerScreen';
import { Stack } from '@/components/layout/Stack';
import { BackgroundSection } from '@/features/background/components/BackgroundSection';
import { useEdgeSwipeOnly } from '@/hooks/useDrawerSwipe';

const BackgroundScreen = () => {
  useEdgeSwipeOnly();

  const { t } = useTranslation();

  return (
    <DrawerScreen scroll title={t('background.title')}>
      <Stack>
        <BackgroundSection />
      </Stack>
    </DrawerScreen>
  );
};

export default BackgroundScreen;
