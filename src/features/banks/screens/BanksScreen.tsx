import { useLiveQuery } from '@/lib/db/live';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Loader } from '@/components/feedback/Loader';
import { DrawerScreen } from '@/components/layout/DrawerScreen';
import { Stack } from '@/components/layout/Stack';
import { Section } from '@/components/rows/Section';
import { Button } from '@/components/ui/Button';
import { ConnectionCard } from '@/features/banks/components/ConnectionCard';
import {
  connectableNow,
  institutions,
} from '@/features/banks/domain/institutions';
import { ToggleRow } from '@/components/rows/ToggleRow';
import { useAutoDraft } from '@/features/notifications/hooks/useAutoDraft';
import { useTransactionPrefs } from '@/store/transaction-prefs';
import { NoticeCatcher } from '@/features/notifications/components/NoticeCatcher';
import { BankLinks } from '@/features/notifications/components/BankLinks';
import { connectionListQuery } from '@/lib/db/repositories/connections';

const OPEN = institutions.filter(connectableNow);

const BanksScreen = () => {
  const { t } = useTranslation();
  const router = useRouter();

  const { data: connections, ready } = useLiveQuery(connectionListQuery());
  const [autoDraft, setAutoDraft] = useAutoDraft();

  const prefs = useTransactionPrefs();
  const change = useTransactionPrefs((state) => state.set);

  const connectionFor = (institutionId: string) =>
    (connections ?? []).find((row) => row.institutionId === institutionId) ??
    null;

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
        <Section title={t('connections.banksTitle')}>
          <ToggleRow
            label={t('transactions.bankDraftFirst')}
            value={prefs.bankDraftFirst}
            onValueChange={(value) => void change('bankDraftFirst', value)}
          />

          <ToggleRow
            label={t('notices.autoDraft')}
            hint={t('notices.autoDraftHint')}
            value={autoDraft}
            onValueChange={(value) => void setAutoDraft(value)}
          />
        </Section>

        {OPEN.map((institution) => {
          const connection = connectionFor(institution.id);

          return connection ? (
            <ConnectionCard key={connection.id} connection={connection} />
          ) : (
            <Section
              key={institution.id}
              title={institution.name}
              hint={t('connections.emptyHint')}
            >
              <Button
                variant="outline"
                label={t('connections.add')}
                onPress={() => router.push('/api-keys')}
              />
            </Section>
          );
        })}

        <BankLinks />

        <NoticeCatcher />
      </Stack>
    </DrawerScreen>
  );
};

export default BanksScreen;
