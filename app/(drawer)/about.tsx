import Constants from 'expo-constants';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Screen } from '@/components/layout/screen';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';

const AboutScreen = () => {
  const { t } = useTranslation();

  return (
    <Screen scroll className="px-4 py-4">
      <View className="gap-4">
        <Card>
          <Text variant="heading">{t('common.appName')}</Text>
          <Text variant="caption">{t('common.tagline')}</Text>
        </Card>

        <Card>
          <View className="flex-row items-center py-2">
            <Text className="flex-1">{t('settings.version')}</Text>
            <Text variant="caption">
              {Constants.expoConfig?.version ?? '1.0.0'}
            </Text>
          </View>
        </Card>

        <Card>
          <Text variant="caption">{t('about.attribution')}</Text>
        </Card>
      </View>
    </Screen>
  );
};

export default AboutScreen;
