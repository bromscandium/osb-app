import { useTranslation } from 'react-i18next';

import { Section } from '@/components/rows/Section';
import { useAppearanceStore } from '@/store/appearance';
import { AppIconField } from './AppIconField';

export const AppIconSection = () => {
  const { t } = useTranslation();
  const { appIcon, changingIcon, setAppIcon } = useAppearanceStore();

  return (
    <Section title={t('appearance.appIcon')} hint={t('appearance.appIconHint')}>
      <AppIconField
        value={appIcon}
        busy={changingIcon}
        onChange={(name) => void setAppIcon(name)}
      />
    </Section>
  );
};
