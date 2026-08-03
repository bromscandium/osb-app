import Constants from 'expo-constants';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView } from 'react-native';

import { CustomSettingsRow } from '@/components/customs/CustomSettingsRow';
import { Screen } from '@/components/layout/screen';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { buildSettingsSections } from '@/features/settings/sections';

const SettingsScreen = () => {
  const { t } = useTranslation();
  const version = Constants.expoConfig?.version ?? '1.0.0';
  const sections = useMemo(() => buildSettingsSections({ version }), [version]);

  return (
    <Screen title={t('settings.title')}>
      <ScrollView contentContainerClassName="gap-4 px-4 pb-8">
        {sections.map((section) => (
          <Card key={section.key}>
            <Text variant="label" tone="muted">
              {t(section.titleKey)}
            </Text>
            {section.rows.map((row) => (
              <CustomSettingsRow key={row.key} row={row} />
            ))}
            {section.hintKey ? (
              <Text variant="caption">{t(section.hintKey)}</Text>
            ) : null}
          </Card>
        ))}
      </ScrollView>
    </Screen>
  );
};

export default SettingsScreen;
