import { useTranslation } from 'react-i18next';

import { PlaceholderScreen } from '@/components/states/placeholder-screen';

const ImportExportScreen = () => {
  const { t } = useTranslation();

  return (
    <PlaceholderScreen
      icon="FileUp"
      message={t('importExport.empty')}
      hint={t('importExport.emptyHint')}
    />
  );
};

export default ImportExportScreen;
