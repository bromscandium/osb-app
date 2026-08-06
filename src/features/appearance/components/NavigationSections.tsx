import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Section } from '@/components/rows/Section';
import { ToggleRow } from '@/components/rows/ToggleRow';
import { useNavigationStore } from '@/store/navigation';
import { TabSettings } from './TabSettings';

export const NavigationSections = () => {
  const { t } = useTranslation();

  const { keepDrawerOpen, visibleTabs, setKeepDrawerOpen, setVisibleTabs } =
    useNavigationStore();

  return (
    <>
      <Section title={t('appearance.drawer')} hint={t('appearance.drawerHint')}>
        <ToggleRow
          label={t('appearance.keepDrawerOpen')}
          hint={t('appearance.keepDrawerOpenHint')}
          value={keepDrawerOpen}
          onValueChange={(value) => void setKeepDrawerOpen(value)}
        />
      </Section>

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
