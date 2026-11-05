import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { OptionList } from '@/components/choice/OptionList';
import { Section } from '@/components/rows/Section';
import { ToggleRow } from '@/components/rows/ToggleRow';
import { startNodes, useNavigationStore } from '@/store/navigation';
import type { TranslationKey } from '@/lib/i18n/keys';
import { canHide, canShow, TAB_DEFINITIONS } from '@/config/tab-config';
import { reportTabList, shownTabs } from '@/features/reports/domain/tabs';
import { asIconName } from '@/components/icons/names';
import { TabSettings } from './TabSettings';

const START_LABELS: Record<string, TranslationKey> = {
  dashboard: 'tabs.dashboard',
  assistant: 'settings.ai',
};

export const NavigationSections = () => {
  const { t } = useTranslation();

  const {
    visibleTabs,
    setVisibleTabs,
    startNode,
    setStartNode,
    reportOrder,
    hiddenReports,
    setReportPanels,
    showIsland,
    setShowIsland,
  } = useNavigationStore();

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

      <Section>
        <ToggleRow
          label={t('appearance.showIsland')}
          value={showIsland}
          onValueChange={(value) => void setShowIsland(value)}
        />
      </Section>

      <Section title={t('appearance.tabs')}>
        <View className="pt-1">
          <TabSettings
            entries={TAB_DEFINITIONS.map((tab) => ({
              name: tab.name,
              label: t(tab.labelKey),
              icon: tab.icon,
            }))}
            visible={visibleTabs}
            onChange={(tabs) => void setVisibleTabs(tabs)}
            canHide={canHide}
            canShow={canShow}
          />
        </View>
      </Section>

      <Section title={t('appearance.reportPanels')}>
        <View className="pt-1">
          <TabSettings
            entries={reportTabList.map((tab) => ({
              name: tab.key,
              label: t(tab.titleKey),
              icon: asIconName(tab.icon) ?? 'LayoutDashboard',
            }))}
            visible={shownTabs(reportOrder, hiddenReports)}
            onChange={(panels) => void setReportPanels(panels)}
            canHide={(_name, shown) => shown.length > 1}
            canShow={() => true}
          />
        </View>
      </Section>
    </>
  );
};
