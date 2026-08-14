import { useTranslation } from 'react-i18next';

import { Section } from '@/components/rows/Section';
import { ToggleRow } from '@/components/rows/ToggleRow';
import { NotImplementedBanner } from '@/components/states/NotImplementedBanner';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';

export const CloudPanel = () => {
  const { t } = useTranslation();

  return (
    <>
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
    </>
  );
};
