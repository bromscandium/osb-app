import { useTranslation } from 'react-i18next';

import { PlaceholderScreen } from '@/components/states/placeholder-screen';

const FaqScreen = () => {
  const { t } = useTranslation();

  return (
    <PlaceholderScreen
      title={t('settings.faq')}
      icon="Info"
      message={t('faq.empty')}
      hint={t('faq.emptyHint')}
    />
  );
};

export default FaqScreen;
