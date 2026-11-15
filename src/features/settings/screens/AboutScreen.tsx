import Constants from 'expo-constants';
import * as Linking from 'expo-linking';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Stack } from '@/components/layout/Stack';
import { buildLine, shownVersion } from '@/features/settings/domain/build-line';
import { DiagnosticsSection } from '@/features/settings/components/DiagnosticsSection';
import { readBuild } from '@modules/osb-build';

import { Section } from '@/components/rows/Section';
import { OsbLogo } from '@/components/brand/OsbLogo';
import { BrandMark } from '@/components/navigation/BrandMark';
import { DrawerScreen } from '@/components/layout/DrawerScreen';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import {
  REPOSITORY_URL,
  AUTHOR,
  AUTHOR_URL,
  AUTHOR_SITE_URL,
  CONTACT_EMAIL,
  ISSUES_URL,
} from '@/config/project';

const BUILD = buildLine(readBuild(), Constants.expoConfig?.extra?.codename);

const AboutScreen = () => {
  const { t } = useTranslation();

  return (
    <DrawerScreen scroll title={t('settings.about')}>
      <Stack>
        <Section>
          <View className="flex-row items-center gap-2">
            <BrandMark size={24} />
            <Text variant="heading">{t('common.appName')}</Text>
          </View>
          <Text variant="caption">{t('common.tagline')}</Text>
          <View className="flex-row items-center pt-3">
            <Text className="flex-1">{t('settings.version')}</Text>
            <Text variant="caption">
              {shownVersion(readBuild(), Constants.expoConfig?.version)}
            </Text>
          </View>
          {BUILD ? (
            <View className="flex-row items-center">
              <Text className="flex-1">{t('settings.build')}</Text>
              <Text variant="caption">{BUILD}</Text>
            </View>
          ) : null}
        </Section>

        <Section title={t('about.author')}>
          <View className="flex-row items-center gap-2 py-2">
            <OsbLogo width={44} />
            <Text className="flex-1">{AUTHOR}</Text>
            <Text variant="caption">{t('about.maintainer')}</Text>
          </View>
          <Text variant="caption">{t('about.authorHint')}</Text>
        </Section>

        <Section title={t('about.donate')} hint={t('about.donateHint')}>
          <Button
            variant="outline"
            label={t('about.openIssues')}
            onPress={() => void Linking.openURL(ISSUES_URL)}
          />
        </Section>

        <Section title={t('about.contact')}>
          <View className="gap-2 pt-2">
            <Button
              variant="outline"
              label={t('about.writeToAuthor')}
              onPress={() => void Linking.openURL(`mailto:${CONTACT_EMAIL}`)}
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
        </Section>

        <DiagnosticsSection />

        <Section title={t('about.source')} hint={t('about.sourceHint')}>
          <Button
            variant="outline"
            label={t('about.openRepository')}
            onPress={() => void Linking.openURL(REPOSITORY_URL)}
          />
        </Section>
      </Stack>
    </DrawerScreen>
  );
};

export default AboutScreen;
