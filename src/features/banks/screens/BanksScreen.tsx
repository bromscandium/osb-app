import { useLiveQuery } from '@/lib/db/live';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Loader } from '@/components/feedback/Loader';
import { DrawerScreen } from '@/components/layout/DrawerScreen';
import { Stack } from '@/components/layout/Stack';
import { ConnectionCard } from '@/features/banks/components/ConnectionCard';
import { NoticeCatcher } from '@/features/notifications/components/NoticeCatcher';
import { BankLinks } from '@/features/notifications/components/BankLinks';
import { connectionListQuery } from '@/lib/db/repositories/connections';

const BanksScreen = () => {
  const { t } = useTranslation();

  const { data: connections, ready } = useLiveQuery(connectionListQuery());

  if (!ready)
    return (
      <DrawerScreen title={t('tabs.banks')}>
        <View className="flex-1 items-center justify-center py-10">
          <Loader />
        </View>
      </DrawerScreen>
    );

  return (
    <DrawerScreen scroll title={t('tabs.banks')}>
      <Stack>
        {(connections ?? []).map((connection) => (
          <ConnectionCard key={connection.id} connection={connection} />
        ))}

        <BankLinks />

        <NoticeCatcher />
      </Stack>
    </DrawerScreen>
  );
};

export default BanksScreen;
