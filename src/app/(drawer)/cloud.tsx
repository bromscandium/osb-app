import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { CustomSection } from '@/components/customs/CustomSection';
import { CustomToggleRow } from '@/components/customs/CustomToggleRow';
import { DrawerScreen } from '@/components/layout/drawer-screen';
import { NotImplementedBanner } from '@/components/states/NotImplementedBanner';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { LAYOUT } from '@/lib/spacing';

const CloudScreen = () => {
  const { t } = useTranslation();

  return (
    <DrawerScreen scroll className={LAYOUT.screen} title={t('settings.cloud')}>
      <View className="gap-4">
        <NotImplementedBanner hint={t('cloud.plannedHint')} />

        <CustomSection title={t('cloud.account')} hint={t('cloud.accountHint')}>
          <Button variant="outline" disabled label={t('cloud.connect')} />
        </CustomSection>

        <CustomSection title={t('cloud.backup')} hint={t('cloud.backupHint')}>
          <CustomToggleRow
            label={t('cloud.autoBackup')}
            hint={t('cloud.autoBackupHint')}
            value={false}
            disabled
            onValueChange={() => undefined}
          />

          <Text variant="caption">{t('cloud.neverBackedUp')}</Text>
        </CustomSection>

        <CustomSection title={t('cloud.privacy')}>
          <Text variant="caption">{t('cloud.privacyHint')}</Text>
        </CustomSection>
      </View>
    </DrawerScreen>
  );
};

export default CloudScreen;
