import { useTranslation } from 'react-i18next';

import { ScrollArea } from '@/components/layout/ScrollArea';
import { Screen } from '@/components/layout/Screen';
import { LAYOUT } from '@/config/spacing';
import { ConnectPanel } from '@/features/banks/components/ConnectPanel';

const ApiKeysScreen = () => {
  const { t } = useTranslation();

  return (
    <Screen back padded={false} title={t('settings.apiKeys')}>
      <ScrollArea contentContainerClassName={LAYOUT.screen}>
        <ConnectPanel />
      </ScrollArea>
    </Screen>
  );
};

export default ApiKeysScreen;
