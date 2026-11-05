import { useState } from 'react';
import { SlideTabs } from '@/components/choice/SlideTabs';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { ScreenList } from '@/components/layout/ScreenList';
import { Screen } from '@/components/layout/Screen';
import { LAYOUT } from '@/config/spacing';
import { ApiKeyField } from '@/features/settings/components/ApiKeyField';
import { ConnectPanel } from '@/features/banks/components/ConnectPanel';
import { ScrollArea } from '@/components/layout/ScrollArea';
import {
  keyTabs,
  sectionsIn,
  slotsIn,
  TAB_TITLES,
  type KeyTab,
} from '@/features/settings/domain/api-keys';

const ApiKeysScreen = () => {
  const { t } = useTranslation();

  const [tab, setTab] = useState<KeyTab>('currencies');

  return (
    <Screen back padded={false} title={t('settings.apiKeys')}>
      <SlideTabs
        value={tab}
        onChange={setTab}
        tabs={keyTabs.map((value) => ({
          value,
          label: t(TAB_TITLES[value]),
        }))}
      >
        {keyTabs.map((value) =>
          value === 'banking' ? (
            <ScrollArea key={value} contentContainerClassName={LAYOUT.screen}>
              <ConnectPanel />
            </ScrollArea>
          ) : (
            <View key={value} className="flex-1">
              <ScreenList
                data={sectionsIn(value).flatMap((section) => slotsIn(section))}
                keyExtractor={(slot) => slot.id}
                contentContainerStyle={{ gap: 16, paddingVertical: 12 }}
                renderItem={({ item: slot }) => <ApiKeyField slot={slot} />}
              />
            </View>
          ),
        )}
      </SlideTabs>
    </Screen>
  );
};

export default ApiKeysScreen;
