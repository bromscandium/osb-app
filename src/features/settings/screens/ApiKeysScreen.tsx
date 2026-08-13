import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Segmented } from '@/components/choice/Segmented';
import { DrawerScreen } from '@/components/layout/DrawerScreen';
import { Stack } from '@/components/layout/Stack';
import { Section } from '@/components/rows/Section';
import { Text } from '@/components/ui/Text';
import { ApiKeyField } from '@/features/settings/components/ApiKeyField';
import {
  keyTabs,
  sectionsIn,
  slotsIn,
  SECTION_HINTS,
  SECTION_TITLES,
  TAB_TITLES,
  type KeyTab,
} from '@/features/settings/domain/api-keys';

const ApiKeysScreen = () => {
  const { t } = useTranslation();
  const [tab, setTab] = useState<KeyTab>('currencies');

  return (
    <DrawerScreen
      scroll
      title={t('settings.apiKeys')}
      headerBelow={
        <Segmented
          value={tab}
          onChange={setTab}
          options={keyTabs.map((value) => ({
            value,
            label: t(TAB_TITLES[value]),
          }))}
        />
      }
    >
      <Stack>
        <Text variant="caption">{t('settings.apiKeysHint')}</Text>

        {sectionsIn(tab).map((section) => (
          <Section
            key={section}
            title={t(SECTION_TITLES[section])}
            hint={t(SECTION_HINTS[section])}
          >
            <Stack>
              {slotsIn(section).map((slot) => (
                <ApiKeyField key={slot.id} slot={slot} />
              ))}
            </Stack>
          </Section>
        ))}
      </Stack>
    </DrawerScreen>
  );
};

export default ApiKeysScreen;
