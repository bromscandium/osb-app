import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { OptionList } from '@/components/choice/OptionList';
import { Section } from '@/components/rows/Section';
import { startNodes, useNavigationStore } from '@/store/navigation';
import type { TranslationKey } from '@/lib/i18n/keys';
import { TabSettings } from './TabSettings';

const START_LABELS: Record<string, TranslationKey> = {
  dashboard: 'tabs.dashboard',
  assistant: 'settings.ai',
};

export const NavigationSections = () => {
  const { t } = useTranslation();

  const { visibleTabs, setVisibleTabs, startNode, setStartNode } =
    useNavigationStore();

  return (
    <>
      <Section title={t('appearance.startNode')}>
        <OptionList
          selected={startNode}
          onSelect={(value) => void setStartNode(value)}
          options={startNodes.map((value) => ({
            value,
            label: t(START_LABELS[value] ?? 'tabs.dashboard'),
          }))}
        />
      </Section>

      <Section title={t('appearance.tabs')}>
        <View className="pt-1">
          <TabSettings
            visible={visibleTabs}
            onChange={(tabs) => void setVisibleTabs(tabs)}
          />
        </View>
      </Section>
    </>
  );
};
