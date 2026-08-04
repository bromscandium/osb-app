import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { CustomSection } from '@/components/customs/CustomSection';
import { DrawerScreen } from '@/components/layout/drawer-screen';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { LAYOUT } from '@/lib/spacing';

const ConnectionsScreen = () => {
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <DrawerScreen
      scroll
      className={LAYOUT.screen}
      title={t('settings.connections')}
    >
      <View className="gap-4">
        <CustomSection
          title={t('connections.manualTitle')}
          hint={t('connections.manualHint')}
        >
          <Button
            variant="outline"
            label={t('accounts.new')}
            onPress={() => router.push('/account/new')}
          />
        </CustomSection>

        <CustomSection
          title={t('connections.banksTitle')}
          hint={t('connections.emptyHint')}
        >
          <Text variant="caption">{t('connections.empty')}</Text>
        </CustomSection>
      </View>
    </DrawerScreen>
  );
};

export default ConnectionsScreen;
