import Constants from 'expo-constants';
import * as Linking from 'expo-linking';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { CustomSection } from '@/components/customs/CustomSection';
import { Screen } from '@/components/layout/screen';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { REPOSITORY_URL, AUTHOR, AUTHOR_URL } from '@/lib/project';

const AboutScreen = () => {
  const { t } = useTranslation();

  return (
    <Screen scroll className="px-4 py-4">
      <View className="gap-4">
        <CustomSection>
          <Text variant="heading">{t('common.appName')}</Text>
          <Text variant="caption">{t('common.tagline')}</Text>
          <View className="flex-row items-center pt-3">
            <Text className="flex-1">{t('settings.version')}</Text>
            <Text variant="caption">
              {Constants.expoConfig?.version ?? '1.0.0'}
            </Text>
          </View>
        </CustomSection>

        <CustomSection title={t('about.author')}>
          <View className="flex-row items-center py-2">
            <Text className="flex-1">{AUTHOR}</Text>
            <Text variant="caption">{t('about.maintainer')}</Text>
          </View>
          <Text variant="caption">{t('about.authorHint')}</Text>
        </CustomSection>

        <CustomSection title={t('about.source')} hint={t('about.sourceHint')}>
          <View className="gap-2 pt-2">
            <Button
              variant="outline"
              label={t('about.openRepository')}
              onPress={() => void Linking.openURL(REPOSITORY_URL)}
            />
            <Button
              variant="ghost"
              label={t('about.openProfile')}
              onPress={() => void Linking.openURL(AUTHOR_URL)}
            />
          </View>
        </CustomSection>

        <CustomSection title={t('about.licence')}>
          <Text variant="caption">{t('about.licenceHint')}</Text>
        </CustomSection>
      </View>
    </Screen>
  );
};

export default AboutScreen;
