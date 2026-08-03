import { Landmark } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { PlaceholderScreen } from '@/components/states/placeholder-screen';

const ConnectionsScreen = () => {
  const { t } = useTranslation();

  return (
    <PlaceholderScreen
      title={t('settings.connections')}
      icon={Landmark}
      message={t('connections.empty')}
      hint={t('connections.emptyHint')}
    />
  );
};

export default ConnectionsScreen;
