import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import PagerView from 'react-native-pager-view';

import { Segmented } from '@/components/choice/Segmented';
import { ScreenList } from '@/components/layout/ScreenList';
import { DrawerScreen } from '@/components/layout/DrawerScreen';
import { Stack } from '@/components/layout/Stack';
import { Section } from '@/components/rows/Section';
import { Text } from '@/components/ui/Text';
import { ApiKeyField } from '@/features/settings/components/ApiKeyField';
import {
  keyTabs,
  sectionsIn,
  slotsIn,
  SECTION_HINTS,
  SECTION_TITLES,
  TAB_TITLES,
  type KeyTab,
} from '@/features/settings/domain/api-keys';

const ApiKeysScreen = () => {
  const { t } = useTranslation();
  const pager = useRef<PagerView>(null);
  const [tab, setTab] = useState<KeyTab>('currencies');

  return (
    <DrawerScreen
      padded={false}
      title={t('settings.apiKeys')}
      headerBelow={
        <Segmented
          value={tab}
          onChange={(value) => {
            setTab(value);
            pager.current?.setPage(keyTabs.indexOf(value));
          }}
          options={keyTabs.map((value) => ({
            value,
            label: t(TAB_TITLES[value]),
          }))}
        />
      }
    >
      <PagerView
        ref={pager}
        style={{ flex: 1 }}
        initialPage={keyTabs.indexOf(tab)}
        onPageSelected={(event) => {
          const next = keyTabs[event.nativeEvent.position];
          if (next) setTab(next);
        }}
      >
        {keyTabs.map((value) => (
          <View key={value} className="flex-1">
            <ScreenList
              data={sectionsIn(value)}
              keyExtractor={(section) => section}
              ListHeaderComponent={
                <Text variant="caption" className="pb-2 pt-3">
                  {t('settings.apiKeysHint')}
                </Text>
              }
              renderItem={({ item: section }) => (
                <Section
                  title={t(SECTION_TITLES[section])}
                  hint={t(SECTION_HINTS[section])}
                >
                  <Stack>
                    {slotsIn(section).map((slot) => (
                      <ApiKeyField key={slot.id} slot={slot} />
                    ))}
                  </Stack>
                </Section>
              )}
            />
          </View>
        ))}
      </PagerView>
    </DrawerScreen>
  );
};

export default ApiKeysScreen;
