import { useTranslation } from 'react-i18next';
import { Stack } from '@/components/layout/Stack';

import { Section } from '@/components/rows/Section';
import { Screen } from '@/components/layout/Screen';
import { DrawerButton } from '@/components/navigation/DrawerButton';
import { Text } from '@/components/ui/Text';

const BanksScreen = () => {
  const { t } = useTranslation();

  return (
    <Screen
      scroll
      leading={<DrawerButton label={t('common.menu')} />}
      title={t('tabs.banks')}
    >
      <Stack>
        <Section
          title={t('connections.banksTitle')}
          hint={t('connections.emptyHint')}
        >
          <Text variant="caption">{t('connections.empty')}</Text>
        </Section>
      </Stack>
    </Screen>
  );
};

export default BanksScreen;
