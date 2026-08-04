import Constants from 'expo-constants';
import * as Linking from 'expo-linking';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { CustomSection } from '@/components/customs/CustomSection';
import { AuthorMark } from '@/components/navigation/AuthorMark';
import { BrandMark } from '@/components/navigation/BrandMark';
import { DrawerScreen } from '@/components/layout/drawer-screen';
import { LAYOUT } from '@/lib/spacing';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import {
  REPOSITORY_URL,
  AUTHOR,
  AUTHOR_URL,
  AUTHOR_SITE_URL,
  CONTACT_EMAIL,
} from '@/lib/project';

const AboutScreen = () => {
  const { t } = useTranslation();

  return (
    <DrawerScreen scroll className={LAYOUT.screen} title={t('settings.about')}>
      <View className="gap-4">
        <CustomSection>
          <View className="flex-row items-center gap-2">
            <BrandMark size={24} />
            <Text variant="heading">{t('common.appName')}</Text>
          </View>
          <Text variant="caption">{t('common.tagline')}</Text>
          <View className="flex-row items-center pt-3">
            <Text className="flex-1">{t('settings.version')}</Text>
            <Text variant="caption">
              {Constants.expoConfig?.version ?? '1.0.0'}
            </Text>
          </View>
        </CustomSection>

        <CustomSection title={t('about.author')}>
          <View className="flex-row items-center gap-2 py-2">
            <AuthorMark size={28} />
            <Text className="flex-1">{AUTHOR}</Text>
            <Text variant="caption">{t('about.maintainer')}</Text>
          </View>
          <Text variant="caption">{t('about.authorHint')}</Text>
        </CustomSection>

        <CustomSection title={t('about.contact')} hint={CONTACT_EMAIL}>
          <Button
            variant="outline"
            label={t('about.writeToAuthor')}
            onPress={() => void Linking.openURL(`mailto:${CONTACT_EMAIL}`)}
          />
        </CustomSection>

        <CustomSection title={t('about.source')} hint={t('about.sourceHint')}>
          <View className="gap-2 pt-2">
            <Button
              variant="outline"
              label={t('about.openRepository')}
              onPress={() => void Linking.openURL(REPOSITORY_URL)}
            />
            <Button
              variant="outline"
              label={t('about.openProfile')}
              onPress={() => void Linking.openURL(AUTHOR_URL)}
            />
            <Button
              variant="outline"
              label={t('about.openSite')}
              onPress={() => void Linking.openURL(AUTHOR_SITE_URL)}
            />
          </View>
        </CustomSection>

        <CustomSection title={t('about.licence')}>
          <Text variant="caption">{t('about.licenceHint')}</Text>
        </CustomSection>
      </View>
    </DrawerScreen>
  );
};

export default AboutScreen;
