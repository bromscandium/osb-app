import { Bot } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { PlaceholderScreen } from '@/components/states/placeholder-screen';

const AiScreen = () => {
  const { t } = useTranslation();

  return (
    <PlaceholderScreen
      title={t('settings.ai')}
      icon={Bot}
      message={t('ai.empty')}
      hint={t('settings.aiKeyHint')}
    />
  );
};

export default AiScreen;
