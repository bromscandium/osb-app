import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import { Screen } from '@/components/layout/Screen';
import { usePreferencesStore } from '@/store/preferences';
import { AccountForm } from '@/features/accounts/components/AccountForm';
import {
  createAccount,
  ensureDefaultAccountTypes,
} from '@/lib/db/repositories/accounts';

const NewAccountScreen = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const baseCurrency = usePreferencesStore((state) => state.baseCurrency);

  useEffect(() => {
    void ensureDefaultAccountTypes();
  }, []);

  return (
    <Screen scroll back title={t('accounts.new')}>
      <AccountForm
        submitLabel={t('common.save')}
        initial={{
          archived: false,
          name: '',
          typeId: null,
          currency: baseCurrency,
          openingBalance: '',
          hidden: false,
          icon: null,
          color: null,
        }}
        onSubmit={async (values) => {
          await createAccount(values);
          router.back();
        }}
      />
    </Screen>
  );
};

export default NewAccountScreen;
