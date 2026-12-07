import { useSegments } from 'expo-router';
import { NativeTabs, type SFSymbolIcon } from 'expo-router/native-tabs';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { BottomSpaceProvider } from '@/components/navigation/BottomSpace';
import { ASSISTANT_NODE, SETTINGS_NODE } from '@/config/hub-config';
import { TAB_DEFINITIONS } from '@/config/tab-config';
import type { TranslationKey } from '@/lib/i18n/keys';
import { useTheme } from '@/lib/theme';
import { useChromeStore } from '@/store/chrome';

interface Props {
  folders: readonly string[];
  showIsland: boolean;
}

type TabSfSymbol = Extract<SFSymbolIcon['sf'], string>;

const SF_ICONS: Record<string, TabSfSymbol> = {
  index: 'list.bullet.rectangle',
  calendar: 'calendar',
  budgets: 'target',
  reports: 'chart.pie',
  recurring: 'repeat',
};

const TAB_TITLES: Record<string, TranslationKey> = {
  [ASSISTANT_NODE]: 'settings.ai',
  [SETTINGS_NODE]: 'settings.title',
  ...Object.fromEntries(TAB_DEFINITIONS.map((tab) => [tab.name, tab.labelKey])),
};

const activeTabName = (segments: readonly string[]): string => {
  const second = segments[1];

  return second && second in TAB_TITLES ? second : 'index';
};

const NativeTabHeader = () => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const segments = useSegments();
  const active = activeTabName(segments);
  const action = useChromeStore((store) => store.parts[active]?.action ?? null);
  const titleKey = TAB_TITLES[active] ?? 'tabs.transactions';

  return (
    <View className="bg-background" style={{ paddingTop: insets.top }}>
      <ScreenHeader
        title={t(titleKey)}
        action={
          action ? (
            <View
              className="items-end justify-center"
              style={{ minHeight: 44 }}
            >
              {action}
            </View>
          ) : undefined
        }
      />
    </View>
  );
};

export const NativeTabShell = ({ folders, showIsland }: Props) => {
  const { t } = useTranslation();
  const theme = useTheme();

  return (
    <BottomSpaceProvider extra={0}>
      <View className="flex-1 bg-background">
        <NativeTabHeader />

        <NativeTabs
          tintColor={theme.primary}
          hidden={!showIsland}
          minimizeBehavior="onScrollDown"
        >
          <NativeTabs.Trigger name={ASSISTANT_NODE}>
            <NativeTabs.Trigger.Icon sf="sparkles" />
            <NativeTabs.Trigger.Label>
              {t('settings.ai')}
            </NativeTabs.Trigger.Label>
          </NativeTabs.Trigger>

          {TAB_DEFINITIONS.map((tab) => (
            <NativeTabs.Trigger
              key={tab.name}
              name={tab.name}
              hidden={!folders.includes(tab.name)}
            >
              <NativeTabs.Trigger.Icon sf={SF_ICONS[tab.name] ?? 'circle'} />
              <NativeTabs.Trigger.Label>
                {t(tab.labelKey)}
              </NativeTabs.Trigger.Label>
            </NativeTabs.Trigger>
          ))}

          <NativeTabs.Trigger name={SETTINGS_NODE}>
            <NativeTabs.Trigger.Icon sf="gearshape" />
            <NativeTabs.Trigger.Label>
              {t('settings.title')}
            </NativeTabs.Trigger.Label>
          </NativeTabs.Trigger>
        </NativeTabs>
      </View>
    </BottomSpaceProvider>
  );
};
