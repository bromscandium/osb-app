import { useLiveQuery } from '@/lib/db/live';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Segmented } from '@/components/choice/Segmented';
import { DrawerScreen } from '@/components/layout/DrawerScreen';
import { Stack } from '@/components/layout/Stack';
import { Section } from '@/components/rows/Section';
import { Button } from '@/components/ui/Button';
import { ConnectionCard } from '@/features/banks/components/ConnectionCard';
import {
  connectableNow,
  institutions,
} from '@/features/banks/domain/institutions';
import { NoticeCatcher } from '@/features/notifications/components/NoticeCatcher';
import { BankLinks } from '@/features/notifications/components/BankLinks';
import { connectionListQuery } from '@/lib/db/repositories/connections';

const OPEN = institutions.filter(connectableNow);

const BanksScreen = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const [chosen, setChosen] = useState(OPEN[0]?.id ?? '');

  const { data: connections } = useLiveQuery(connectionListQuery());

  const institution = OPEN.find((one) => one.id === chosen) ?? OPEN[0] ?? null;

  const connection = (connections ?? []).find(
    (row) => row.institutionId === institution?.id,
  );

  return (
    <DrawerScreen
      scroll
      title={t('tabs.banks')}
      headerBelow={
        <Segmented
          value={institution?.id ?? ''}
          onChange={setChosen}
          options={OPEN.map((one) => ({ value: one.id, label: one.name }))}
        />
      }
    >
      <Stack>
        {connection ? (
          <ConnectionCard key={connection.id} connection={connection} />
        ) : (
          <Section
            title={institution?.name ?? t('connections.banksTitle')}
            hint={t('connections.emptyHint')}
          >
            <Button
              variant="outline"
              label={t('connections.add')}
              onPress={() => router.push('/api-keys')}
            />
          </Section>
        )}

        <BankLinks holds="bank" />

        <BankLinks holds="crypto" />

        <NoticeCatcher />
      </Stack>
    </DrawerScreen>
  );
};

export default BanksScreen;
