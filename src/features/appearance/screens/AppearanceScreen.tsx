import { useTranslation } from 'react-i18next';
import { Stack } from '@/components/layout/Stack';

import { DrawerScreen } from '@/components/layout/DrawerScreen';
import { LoadingState } from '@/components/states/LoadingState';
import { useSettled } from '@/hooks/useSettled';
import { AppIconSection } from '../components/AppIconSection';
import { FormatSections } from '../components/FormatSections';
import { MoneyColorSection } from '../components/MoneyColorSection';
import { NavigationSections } from '../components/NavigationSections';
import { PreviewSection } from '../components/PreviewSection';
import { TextSizeSection } from '../components/TextSizeSection';
import { ThemeSections } from '../components/ThemeSections';

const AppearanceScreen = () => {
  const { t } = useTranslation();
  const settled = useSettled();

  return (
    <DrawerScreen
      scroll
      anchored
      title={t('settings.appearance')}
      footer={settled ? <PreviewSection /> : undefined}
    >
      {!settled ? (
        <LoadingState />
      ) : (
        <Stack>
          <ThemeSections />
          <MoneyColorSection />
          <FormatSections />
          <AppIconSection />
          <NavigationSections />
          <TextSizeSection />
        </Stack>
      )}
    </DrawerScreen>
  );
};

export default AppearanceScreen;
