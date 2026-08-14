import { useTranslation } from 'react-i18next';
import { Stack } from '@/components/layout/Stack';

import { DrawerScreen } from '@/components/layout/DrawerScreen';
import { AppIconSection } from '../components/AppIconSection';
import { FormatSections } from '../components/FormatSections';
import { MoneyColorSection } from '../components/MoneyColorSection';
import { NavigationSections } from '../components/NavigationSections';
import { PreviewSection } from '../components/PreviewSection';
import { TextSizeSection } from '../components/TextSizeSection';
import { ThemeSections } from '../components/ThemeSections';
import { useEdgeSwipeOnly } from '@/hooks/useDrawerSwipe';

const AppearanceScreen = () => {
  useEdgeSwipeOnly();

  const { t } = useTranslation();

  return (
    <DrawerScreen scroll title={t('settings.appearance')}>
      <Stack>
        <ThemeSections />
        <MoneyColorSection />
        <FormatSections />
        <AppIconSection />
        <NavigationSections />
        <TextSizeSection />
        <PreviewSection />
      </Stack>
    </DrawerScreen>
  );
};

export default AppearanceScreen;
