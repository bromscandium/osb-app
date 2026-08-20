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
  holdingOf,
  institutions,
  type Holding,
} from '@/features/banks/domain/institutions';
import { NoticeCatcher } from '@/features/notifications/components/NoticeCatcher';
import { BankLinks } from '@/features/notifications/components/BankLinks';
import { connectionListQuery } from '@/lib/db/repositories/connections';

const OPEN = institutions.filter(connectableNow);

const BanksScreen = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const [holds, setHolds] = useState<Holding>('bank');
  const [chosen, setChosen] = useState<Record<Holding, string>>({
    bank: OPEN.find((one) => one.holds === 'bank')?.id ?? '',
    crypto: OPEN.find((one) => one.holds === 'crypto')?.id ?? '',
  });

  const { data: connections } = useLiveQuery(connectionListQuery());

  const open = OPEN.filter((one) => one.holds === holds);
  const institution =
    open.find((one) => one.id === chosen[holds]) ?? open[0] ?? null;

  const connection = (connections ?? []).find(
    (row) => row.institutionId === institution?.id,
  );

  const others = (connections ?? []).filter(
    (row) =>
      holdingOf(row.institutionId) === holds &&
      row.institutionId !== institution?.id,
  );

  return (
    <DrawerScreen
      scroll
      title={t('tabs.banks')}
      headerBelow={
        <Stack gap="field">
          <Segmented
            value={holds}
            onChange={setHolds}
            options={[
              { value: 'bank', label: t('connections.banksTab') },
              { value: 'crypto', label: t('connections.cryptosTab') },
            ]}
          />

          {open.length > 1 ? (
            <Segmented
              value={institution?.id ?? ''}
              onChange={(value) =>
                setChosen((held) => ({ ...held, [holds]: value }))
              }
              options={open.map((one) => ({ value: one.id, label: one.name }))}
            />
          ) : null}
        </Stack>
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

        {others.map((row) => (
          <ConnectionCard key={row.id} connection={row} />
        ))}

        <BankLinks holds={holds} />

        <NoticeCatcher holds={holds} />
      </Stack>
    </DrawerScreen>
  );
};

export default BanksScreen;
