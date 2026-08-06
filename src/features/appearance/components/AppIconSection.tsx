import { useTranslation } from 'react-i18next';

import { Section } from '@/components/rows/Section';
import { useAppearanceStore } from '@/store/appearance';
import { AppIconField } from './AppIconField';

export const AppIconSection = () => {
  const { t } = useTranslation();
  const { appIcon, setAppIcon } = useAppearanceStore();

  return (
    <Section title={t('appearance.appIcon')} hint={t('appearance.appIconHint')}>
      <AppIconField
        value={appIcon}
        onChange={(name) => void setAppIcon(name)}
      />
    </Section>
  );
};
