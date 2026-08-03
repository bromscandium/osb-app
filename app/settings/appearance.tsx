import { Palette } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { PlaceholderScreen } from '@/components/states/placeholder-screen';

const AppearanceScreen = () => {
  const { t } = useTranslation();

  return (
    <PlaceholderScreen
      title={t('settings.appearance')}
      icon={Palette}
      message={t('appearance.empty')}
      hint={t('appearance.emptyHint')}
    />
  );
};

export default AppearanceScreen;
