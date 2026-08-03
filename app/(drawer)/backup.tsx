import { useTranslation } from 'react-i18next';

import { PlaceholderScreen } from '@/components/states/placeholder-screen';

const BackupScreen = () => {
  const { t } = useTranslation();

  return (
    <PlaceholderScreen
      icon="DatabaseBackup"
      message={t('backup.empty')}
      hint={t('backup.emptyHint')}
    />
  );
};

export default BackupScreen;
