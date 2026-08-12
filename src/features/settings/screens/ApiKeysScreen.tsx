import { useTranslation } from 'react-i18next';

import { DrawerScreen } from '@/components/layout/DrawerScreen';
import { Stack } from '@/components/layout/Stack';
import { Section } from '@/components/rows/Section';
import { Text } from '@/components/ui/Text';
import { MetalsKeyField } from '@/features/rates/components/MetalsKeyField';
import { useFormattingStore } from '@/store/formatting';

const ApiKeysScreen = () => {
  const { t } = useTranslation();
  const baseCurrency = useFormattingStore((state) => state.baseCurrency);

  return (
    <DrawerScreen scroll title={t('settings.apiKeys')}>
      <Stack>
        <Text variant="caption">{t('settings.apiKeysHint')}</Text>

        <Section
          title={t('currency.metalsKey')}
          hint={t('currency.metalsKeyHint')}
        >
          <MetalsKeyField baseCurrency={baseCurrency} />
        </Section>

        <Section title={t('settings.aiKey')} hint={t('settings.aiKeyHint')}>
          <Text variant="caption">{t('common.notImplemented')}</Text>
        </Section>
      </Stack>
    </DrawerScreen>
  );
};

export default ApiKeysScreen;
