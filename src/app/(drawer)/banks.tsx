import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Section } from '@/components/rows/Section';
import { Screen } from '@/components/layout/screen';
import { DrawerButton } from '@/components/navigation/DrawerButton';
import { Text } from '@/components/ui/text';

const ConnectionsScreen = () => {
  const { t } = useTranslation();

  return (
    <Screen
      scroll
      leading={<DrawerButton label={t('common.menu')} />}
      title={t('tabs.banks')}
    >
      <View className="gap-4">
        <Section
          title={t('connections.banksTitle')}
          hint={t('connections.emptyHint')}
        >
          <Text variant="caption">{t('connections.empty')}</Text>
        </Section>
      </View>
    </Screen>
  );
};

export default ConnectionsScreen;
