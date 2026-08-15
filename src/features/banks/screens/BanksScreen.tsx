import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Segmented } from '@/components/choice/Segmented';
import { TabPager } from '@/components/choice/TabPager';
import { DrawerScreen } from '@/components/layout/DrawerScreen';
import { ScrollArea } from '@/components/layout/ScrollArea';
import { Stack } from '@/components/layout/Stack';
import { Section } from '@/components/rows/Section';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { LAYOUT } from '@/config/spacing';
import { ConnectionCard } from '@/features/banks/components/ConnectionCard';
import { NoticeTester } from '@/features/banks/components/NoticeTester';
import { connectionListQuery } from '@/lib/db/repositories/connections';
import { useTabEdgeSwipe } from '@/hooks/useDrawerSwipe';

const views = ['connections', 'notifications'] as const;
type BanksView = (typeof views)[number];

const BanksScreen = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const [view, setView] = useState<BanksView>('connections');

  const { data: connections } = useLiveQuery(connectionListQuery());

  useTabEdgeSwipe(views.indexOf(view) === 0);

  return (
    <DrawerScreen
      padded={false}
      title={t('tabs.banks')}
      headerBelow={
        <Segmented
          value={view}
          onChange={setView}
          options={views.map((value) => ({
            value,
            label: t(`connections.view.${value}`),
          }))}
        />
      }
    >
      <TabPager
        index={views.indexOf(view)}
        onIndexChange={(at) => setView(views[at] ?? 'connections')}
      >
        <ScrollArea contentContainerClassName={LAYOUT.screen}>
          <Stack>
            {(connections ?? []).length === 0 ? (
              <Section
                title={t('connections.banksTitle')}
                hint={t('connections.emptyHint')}
              >
                <Text variant="caption">{t('connections.empty')}</Text>
                <Button
                  variant="outline"
                  label={t('connections.institutions')}
                  onPress={() => router.push('/api-keys')}
                />
              </Section>
            ) : (
              (connections ?? []).map((connection) => (
                <ConnectionCard key={connection.id} connection={connection} />
              ))
            )}
          </Stack>
        </ScrollArea>

        <ScrollArea contentContainerClassName={LAYOUT.screen}>
          <Stack>
            <Section
              title={t('connections.notificationsTitle')}
              hint={t('connections.notificationsHint')}
            >
              <Text variant="caption">
                {t('connections.notificationsUnavailable')}
              </Text>
            </Section>

            <NoticeTester />
          </Stack>
        </ScrollArea>
      </TabPager>
    </DrawerScreen>
  );
};

export default BanksScreen;
