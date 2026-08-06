import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { DrawerScreen } from '@/components/layout/DrawerScreen';
import { AppIconSection } from '../components/AppIconSection';
import { FormatSections } from '../components/FormatSections';
import { NavigationSections } from '../components/NavigationSections';
import { PreviewSection } from '../components/PreviewSection';
import { TextSizeSection } from '../components/TextSizeSection';
import { ThemeSections } from '../components/ThemeSections';

const AppearanceScreen = () => {
  const { t } = useTranslation();

  return (
    <DrawerScreen scroll title={t('settings.appearance')}>
      <View className="gap-4">
        <ThemeSections />
        <FormatSections />
        <AppIconSection />
        <NavigationSections />
        <TextSizeSection />
        <PreviewSection />
      </View>
    </DrawerScreen>
  );
};

export default AppearanceScreen;
