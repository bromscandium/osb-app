import { useTranslation } from 'react-i18next';

import { DrawerScreen } from '@/components/layout/DrawerScreen';
import { Stack } from '@/components/layout/Stack';
import { Section } from '@/components/rows/Section';
import { Text } from '@/components/ui/Text';
import { ApiKeyField } from '@/features/settings/components/ApiKeyField';
import {
  keySections,
  slotsIn,
  SECTION_HINTS,
  SECTION_TITLES,
} from '@/features/settings/domain/api-keys';
import { MetalsKeyField } from '@/features/rates/components/MetalsKeyField';
import { useFormattingStore } from '@/store/formatting';

const ApiKeysScreen = () => {
  const { t } = useTranslation();
  const baseCurrency = useFormattingStore((state) => state.baseCurrency);

  return (
    <DrawerScreen scroll title={t('settings.apiKeys')}>
      <Stack>
        <Text variant="caption">{t('settings.apiKeysHint')}</Text>

        {keySections.map((section) => (
          <Section
            key={section}
            title={t(SECTION_TITLES[section])}
            hint={t(SECTION_HINTS[section])}
          >
            <Stack>
              {section === 'metals' ? (
                <MetalsKeyField baseCurrency={baseCurrency} />
              ) : (
                slotsIn(section).map((slot) => (
                  <ApiKeyField key={slot.id} slot={slot} />
                ))
              )}
            </Stack>
          </Section>
        ))}
      </Stack>
    </DrawerScreen>
  );
};

export default ApiKeysScreen;
