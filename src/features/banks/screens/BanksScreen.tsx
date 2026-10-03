import { useLiveQuery } from '@/lib/db/live';
import { useCallback, useState } from 'react';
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
  const [linksReady, setLinksReady] = useState(false);
  const [noticesReady, setNoticesReady] = useState(false);

  const markLinks = useCallback(() => setLinksReady(true), []);
  const [cardsReady, setCardsReady] = useState<ReadonlySet<string>>(new Set());
  const markCard = useCallback(
    (id: string) =>
      setCardsReady((held) => (held.has(id) ? held : new Set([...held, id]))),
    [],
  );
  const markNotices = useCallback(() => setNoticesReady(true), []);

  const loaded =
    ready &&
    linksReady &&
    noticesReady &&
    (connections ?? []).every((connection) => cardsReady.has(connection.id));

  return (
    <DrawerScreen scroll={loaded} title={t('tabs.banks')}>
      {loaded ? null : (
        <View className="flex-1 items-center justify-center py-10">
          <Loader />
        </View>
      )}

      <Stack style={loaded ? undefined : { display: 'none' }}>
        {(connections ?? []).map((connection) => (
          <ConnectionCard
            key={connection.id}
            connection={connection}
            onReady={markCard}
          />
        ))}

        <BankLinks onReady={markLinks} />

        <NoticeCatcher onReady={markNotices} />
      </Stack>
    </DrawerScreen>
  );
};

export default BanksScreen;
