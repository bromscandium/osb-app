import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { CustomSection } from '@/components/customs/CustomSection';
import { Screen } from '@/components/layout/screen';
import { DrawerButton } from '@/components/navigation/DrawerButton';
import { Text } from '@/components/ui/text';
import { LAYOUT } from '@/lib/spacing';

const ConnectionsScreen = () => {
  const { t } = useTranslation();

  return (
    <Screen
      scroll
      className={LAYOUT.screen}
      leading={<DrawerButton label={t('common.menu')} />}
      title={t('tabs.banks')}
    >
      <View className="gap-4">
        <CustomSection
          title={t('connections.banksTitle')}
          hint={t('connections.emptyHint')}
        >
          <Text variant="caption">{t('connections.empty')}</Text>
        </CustomSection>
      </View>
    </Screen>
  );
};

export default ConnectionsScreen;
