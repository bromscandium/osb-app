import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { Icon } from '@/components/icons/Icon';
import { Segmented } from '@/components/choice/Segmented';
import { useTabEdgeSwipe } from '@/hooks/useDrawerSwipe';
import { TabPager } from '@/components/choice/TabPager';
import { ScreenList } from '@/components/layout/ScreenList';
import { Screen } from '@/components/layout/Screen';
import { Overlay } from '@/components/overlays/Overlay';
import { OverlayTitle } from '@/components/overlays/OverlayTitle';
import { Stack } from '@/components/layout/Stack';
import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { LAYOUT } from '@/config/spacing';
import { ApiKeyField } from '@/features/settings/components/ApiKeyField';
import { ConnectPanel } from '@/features/banks/components/ConnectPanel';
import { ScrollArea } from '@/components/layout/ScrollArea';
import { VaultPanel } from '@/features/settings/components/VaultPanel';
import {
  keyTabs,
  sectionsIn,
  slotsIn,
  SECTION_HINTS,
  SECTION_TITLES,
  TAB_TITLES,
  type KeyTab,
} from '@/features/settings/domain/api-keys';
import { useTheme } from '@/lib/theme';

const ApiKeysScreen = () => {
  const { t } = useTranslation();
  const theme = useTheme();

  const [tab, setTab] = useState<KeyTab>('currencies');
  const [explaining, setExplaining] = useState(false);

  useTabEdgeSwipe(keyTabs.indexOf(tab) === 0);

  return (
    <Screen
      back
      padded={false}
      title={t('settings.apiKeys')}
      action={
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('apiKeys.about')}
          onPress={() => setExplaining(true)}
          className="h-11 w-11 items-center justify-center rounded-lg active:opacity-70"
        >
          <Icon name="Info" size={20} color={theme.mutedForeground} />
        </Pressable>
      }
      headerBelow={
        <Segmented
          value={tab}
          onChange={setTab}
          options={keyTabs.map((value) => ({
            value,
            label: t(TAB_TITLES[value]),
          }))}
        />
      }
    >
      <Overlay visible={explaining} onClose={() => setExplaining(false)}>
        <Stack gap="inline">
          <OverlayTitle>{t('apiKeys.about')}</OverlayTitle>
          <Text variant="caption">{t('apiKeys.aboutBody')}</Text>
        </Stack>
      </Overlay>

      <TabPager
        index={keyTabs.indexOf(tab)}
        onIndexChange={(at) => {
          const next = keyTabs[at];
          if (next) setTab(next);
        }}
      >
        {keyTabs.map((value) =>
          value === 'banking' ? (
            <ScrollArea key={value} contentContainerClassName={LAYOUT.screen}>
              <ConnectPanel />
            </ScrollArea>
          ) : (
            <View key={value} className="flex-1">
              <ScreenList
                data={sectionsIn(value)}
                keyExtractor={(section) => section}
                renderItem={({ item: section }) => (
                  <Card className="mb-3 mt-3">
                    <Stack gap="field">
                      <Stack gap="inline">
                        <Text variant="label">
                          {t(SECTION_TITLES[section])}
                        </Text>
                        <Text variant="caption">
                          {t(SECTION_HINTS[section])}
                        </Text>
                      </Stack>

                      {slotsIn(section).map((slot) => (
                        <ApiKeyField key={slot.id} slot={slot} />
                      ))}
                    </Stack>
                  </Card>
                )}
              />
            </View>
          ),
        )}
      </TabPager>

      <View className={`pb-3 ${LAYOUT.screenX}`}>
        <VaultPanel />
      </View>
    </Screen>
  );
};

export default ApiKeysScreen;
