import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Section } from '@/components/rows/Section';
import { ToggleRow } from '@/components/rows/ToggleRow';
import { DrawerScreen } from '@/components/layout/drawer-screen';
import { NotImplementedBanner } from '@/components/states/NotImplementedBanner';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';

const CloudScreen = () => {
  const { t } = useTranslation();

  return (
    <DrawerScreen scroll title={t('settings.cloud')}>
      <View className="gap-4">
        <NotImplementedBanner hint={t('cloud.plannedHint')} />

        <Section title={t('cloud.account')} hint={t('cloud.accountHint')}>
          <Button variant="outline" disabled label={t('cloud.connect')} />
        </Section>

        <Section title={t('cloud.backup')} hint={t('cloud.backupHint')}>
          <ToggleRow
            label={t('cloud.autoBackup')}
            hint={t('cloud.autoBackupHint')}
            value={false}
            disabled
            onValueChange={() => undefined}
          />

          <Text variant="caption">{t('cloud.neverBackedUp')}</Text>
        </Section>

        <Section title={t('cloud.privacy')}>
          <Text variant="caption">{t('cloud.privacyHint')}</Text>
        </Section>
      </View>
    </DrawerScreen>
  );
};

export default CloudScreen;
