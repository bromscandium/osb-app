import { useTranslation } from 'react-i18next';

import { PlaceholderScreen } from '@/components/states/placeholder-screen';

const ConnectionsScreen = () => {
  const { t } = useTranslation();

  return (
    <PlaceholderScreen
      icon="Landmark"
      message={t('connections.empty')}
      hint={t('connections.emptyHint')}
    />
  );
};

export default ConnectionsScreen;
