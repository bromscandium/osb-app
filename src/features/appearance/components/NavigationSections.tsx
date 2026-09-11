import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Section } from '@/components/rows/Section';
import { useNavigationStore } from '@/store/navigation';
import { TabSettings } from './TabSettings';

export const NavigationSections = () => {
  const { t } = useTranslation();

  const { visibleTabs, setVisibleTabs } = useNavigationStore();

  return (
    <>
      <Section title={t('appearance.tabs')} hint={t('appearance.tabsHint')}>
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
