import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import PagerView from 'react-native-pager-view';

import { Icon } from '@/components/icons/Icon';
import { Segmented } from '@/components/choice/Segmented';
import { ScreenList } from '@/components/layout/ScreenList';
import { DrawerScreen } from '@/components/layout/DrawerScreen';
import { Overlay } from '@/components/overlays/Overlay';
import { Stack } from '@/components/layout/Stack';
import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { LAYOUT } from '@/config/spacing';
import { ApiKeyField } from '@/features/settings/components/ApiKeyField';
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
  const pager = useRef<PagerView>(null);

  const [tab, setTab] = useState<KeyTab>('currencies');
  const [explaining, setExplaining] = useState(false);

  return (
    <DrawerScreen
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
      <Overlay visible={explaining} onClose={() => setExplaining(false)}>
        <Stack gap="inline">
          <Text variant="heading">{t('apiKeys.about')}</Text>
          <Text variant="caption">{t('apiKeys.aboutBody')}</Text>
        </Stack>
      </Overlay>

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
              renderItem={({ item: section }) => (
                <Card className="mb-3 mt-3">
                  <Stack gap="field">
                    <Stack gap="inline">
                      <Text variant="label">{t(SECTION_TITLES[section])}</Text>
                      <Text variant="caption">{t(SECTION_HINTS[section])}</Text>
                    </Stack>

                    {slotsIn(section).map((slot) => (
                      <ApiKeyField key={slot.id} slot={slot} />
                    ))}
                  </Stack>
                </Card>
              )}
            />
          </View>
        ))}
      </PagerView>

      <View className={LAYOUT.screenX}>
        <VaultPanel />
      </View>
    </DrawerScreen>
  );
};

export default ApiKeysScreen;
