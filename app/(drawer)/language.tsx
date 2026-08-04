import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { CustomOptionList } from '@/components/customs/CustomOptionList';
import { DrawerScreen } from '@/components/layout/drawer-screen';
import { LAYOUT } from '@/lib/spacing';
import { Card } from '@/components/ui/card';
import { supportedLanguages } from '@/lib/i18n';

const LANGUAGE_LABELS: Record<string, string> = {
  en: 'English',
  ua: 'Українська',
};

const LanguageScreen = () => {
  const { t, i18n } = useTranslation();

  return (
    <DrawerScreen
      scroll
      className={LAYOUT.screen}
      title={t('settings.language')}
    >
      <View className="gap-4">
        <Card>
          <CustomOptionList
            selected={i18n.language}
            onSelect={(value) => void i18n.changeLanguage(value)}
            options={supportedLanguages.map((language) => ({
              value: language,
              label: LANGUAGE_LABELS[language] ?? language,
            }))}
          />
        </Card>
      </View>
    </DrawerScreen>
  );
};

export default LanguageScreen;
