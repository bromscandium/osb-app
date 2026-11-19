import { useLiveQuery } from '@/lib/db/live';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { SlideTabs } from '@/components/choice/SlideTabs';
import { Loader } from '@/components/feedback/Loader';
import { DrawerScreen } from '@/components/layout/DrawerScreen';
import { ScrollArea } from '@/components/layout/ScrollArea';
import { Stack } from '@/components/layout/Stack';
import { LAYOUT } from '@/config/spacing';
import { ConnectionCard } from '@/features/banks/components/ConnectionCard';
import { PendingBankCard } from '@/features/banks/components/PendingBankCard';
import {
  apiInstitutions,
  NOTICES_TAB,
} from '@/features/banks/domain/institutions';
import { BankLinks } from '@/features/notifications/components/BankLinks';
import { NoticeCatcher } from '@/features/notifications/components/NoticeCatcher';
import { readsOtherApps } from '@/lib/platform';
import { connectionListQuery } from '@/lib/db/repositories/connections';

const useReadiness = (ids: readonly string[]) => {
  const [linksReady, setLinksReady] = useState(!readsOtherApps);
  const [noticesReady, setNoticesReady] = useState(!readsOtherApps);
  const [cardsReady, setCardsReady] = useState<ReadonlySet<string>>(new Set());

  const markLinks = useCallback(() => setLinksReady(true), []);
  const markNotices = useCallback(() => setNoticesReady(true), []);
  const markCard = useCallback(
    (id: string) =>
      setCardsReady((held) => (held.has(id) ? held : new Set([...held, id]))),
    [],
  );

  const done =
    linksReady && noticesReady && ids.every((id) => cardsReady.has(id));

  return { done, markLinks, markNotices, markCard };
};

const BanksScreen = () => {
  const { t } = useTranslation();
  const [tab, setTab] = useState(
    readsOtherApps ? NOTICES_TAB : (apiInstitutions[0]?.id ?? NOTICES_TAB),
  );

  const { data: connections, ready } = useLiveQuery(connectionListQuery());
  const rows = connections ?? [];
  const drawn = apiInstitutions.flatMap((institution) => {
    const first = rows.find((row) => row.institutionId === institution.id);

    return first ? [first.id] : [];
  });
  const { done, markLinks, markNotices, markCard } = useReadiness(drawn);
  const loaded = ready && done;

  const noticesPage = (
    <ScrollArea key={NOTICES_TAB} contentContainerClassName={LAYOUT.screen}>
      <Stack>
        <BankLinks onReady={markLinks} />
        <NoticeCatcher onReady={markNotices} />
      </Stack>
    </ScrollArea>
  );

  const bankPages = apiInstitutions.map((institution) => {
    const connection = rows.find((row) => row.institutionId === institution.id);

    return (
      <ScrollArea
        key={institution.id}
        contentContainerClassName={LAYOUT.screen}
      >
        {connection ? (
          <ConnectionCard connection={connection} onReady={markCard} />
        ) : (
          <PendingBankCard
            institution={institution}
            providerId={institution.providerId ?? ''}
          />
        )}
      </ScrollArea>
    );
  });

  return (
    <DrawerScreen padded={false} title={t('tabs.banks')}>
      {loaded ? null : (
        <View className="flex-1 items-center justify-center">
          <Loader />
        </View>
      )}

      <View className="flex-1" style={loaded ? undefined : { display: 'none' }}>
        <SlideTabs
          value={tab}
          onChange={setTab}
          tabs={[
            ...(readsOtherApps
              ? [{ value: NOTICES_TAB, label: t('notifications.title') }]
              : []),
            ...apiInstitutions.map((institution) => ({
              value: institution.id,
              label: institution.name,
            })),
          ]}
        >
          {readsOtherApps ? [noticesPage, ...bankPages] : bankPages}
        </SlideTabs>
      </View>
    </DrawerScreen>
  );
};

export default BanksScreen;
