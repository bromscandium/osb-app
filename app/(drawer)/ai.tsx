import { useTranslation } from 'react-i18next';

import { PlaceholderScreen } from '@/components/states/placeholder-screen';

const AiScreen = () => {
  const { t } = useTranslation();

  return (
    <PlaceholderScreen
      icon="Bot"
      message={t('ai.empty')}
      hint={t('ai.emptyHint')}
    />
  );
};

export default AiScreen;
