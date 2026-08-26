import { useLiveQuery } from '@/lib/db/live';
import { HelpButton } from '@/features/help/components/HelpButton';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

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

  const { data: connections } = useLiveQuery(connectionListQuery());

  const connectionFor = (institutionId: string) =>
    (connections ?? []).find((row) => row.institutionId === institutionId) ??
    null;

  return (
    <DrawerScreen
      scroll
      title={t('tabs.banks')}
      action={<HelpButton section="notices" from="/banks" />}
    >
      <Stack>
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
