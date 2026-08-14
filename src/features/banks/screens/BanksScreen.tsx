import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Segmented } from '@/components/choice/Segmented';
import { TabPager } from '@/components/choice/TabPager';
import { DrawerScreen } from '@/components/layout/DrawerScreen';
import { ScrollArea } from '@/components/layout/ScrollArea';
import { Stack } from '@/components/layout/Stack';
import { Section } from '@/components/rows/Section';
import { Text } from '@/components/ui/Text';
import { LAYOUT } from '@/config/spacing';
import { AccessNote } from '@/features/banks/components/AccessNote';
import { ConnectOverlay } from '@/features/banks/components/ConnectOverlay';
import { ConnectionCard } from '@/features/banks/components/ConnectionCard';
import { InstitutionList } from '@/features/banks/components/InstitutionList';
import { NoticeTester } from '@/features/banks/components/NoticeTester';
import {
  connectableNow,
  type Institution,
} from '@/features/banks/domain/institutions';
import { connectionListQuery } from '@/lib/db/repositories/connections';
import { useTabEdgeSwipe } from '@/hooks/useDrawerSwipe';

const views = ['connections', 'add', 'notifications'] as const;
type BanksView = (typeof views)[number];

const BanksScreen = () => {
  const { t } = useTranslation();
  const [view, setView] = useState<BanksView>('connections');
  const [chosen, setChosen] = useState<Institution | null>(null);
  const [note, setNote] = useState<Institution | null>(null);

  const { data: connections } = useLiveQuery(connectionListQuery);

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
            <InstitutionList
              onChoose={(institution) => {
                if (connectableNow(institution)) setChosen(institution);
                else setNote(institution);
              }}
            />
          </Stack>
        </ScrollArea>

        <ScrollArea contentContainerClassName={LAYOUT.screen}>
          <Stack>
            <Section
              title={t('connections.notificationsTitle')}
              hint={t('connections.notificationsHint')}
            >
              <View className="pt-1">
                <Text variant="caption">
                  {t('connections.notificationsUnavailable')}
                </Text>
              </View>
            </Section>

            <NoticeTester />
          </Stack>
        </ScrollArea>
      </TabPager>

      <ConnectOverlay
        institution={chosen}
        onClose={() => setChosen(null)}
        onConnected={() => setView('connections')}
      />

      <AccessNote institution={note} onClose={() => setNote(null)} />
    </DrawerScreen>
  );
};

export default BanksScreen;
