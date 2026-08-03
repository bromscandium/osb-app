import { DatabaseBackup } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { PlaceholderScreen } from '@/components/states/placeholder-screen';

const BackupScreen = () => {
  const { t } = useTranslation();

  return (
    <PlaceholderScreen
      title={t('settings.backup')}
      icon={DatabaseBackup}
      message={t('backup.empty')}
      hint={t('backup.emptyHint')}
    />
  );
};

export default BackupScreen;
