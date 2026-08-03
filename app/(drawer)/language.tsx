import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { CustomOptionList } from '@/components/customs/CustomOptionList';
import { Screen } from '@/components/layout/screen';
import { Card } from '@/components/ui/card';
import { supportedLanguages } from '@/lib/i18n';

const LANGUAGE_LABELS: Record<string, string> = {
  en: 'English',
  ua: 'Українська',
};

const LanguageScreen = () => {
  const { i18n } = useTranslation();

  return (
    <Screen scroll className="px-4 py-4">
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
    </Screen>
  );
};

export default LanguageScreen;
