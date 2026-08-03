import { Stack } from 'expo-router';
import { Check } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, View } from 'react-native';

import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { supportedLanguages } from '@/lib/i18n';
import { useTheme } from '@/lib/theme';

const LANGUAGE_LABELS: Record<string, string> = {
  en: 'English',
  ua: 'Українська',
};

const LanguageScreen = () => {
  const { t, i18n } = useTranslation();
  const theme = useTheme();

  return (
    <>
      <Stack.Screen options={{ title: t('settings.language') }} />
      <ScrollView contentContainerClassName="gap-4 px-4 py-4">
        <Card>
          {supportedLanguages.map((language) => (
            <Pressable
              key={language}
              accessibilityRole="button"
              className="flex-row items-center py-3 active:opacity-70"
              onPress={() => void i18n.changeLanguage(language)}
            >
              <View className="flex-1">
                <Text>{LANGUAGE_LABELS[language] ?? language}</Text>
              </View>
              {i18n.language === language ? (
                <Check color={theme.primary} size={18} strokeWidth={2} />
              ) : null}
            </Pressable>
          ))}
        </Card>
      </ScrollView>
    </>
  );
};

export default LanguageScreen;
