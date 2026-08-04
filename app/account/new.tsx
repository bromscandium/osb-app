import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import { Screen } from '@/components/layout/screen';
import { BackButton } from '@/components/navigation/BackButton';
import { AccountForm } from '@/features/accounts/AccountForm';
import {
  createAccount,
  ensureDefaultAccountTypes,
} from '@/features/accounts/queries';

const NewAccountScreen = () => {
  const { t } = useTranslation();
  const router = useRouter();

  useEffect(() => {
    void ensureDefaultAccountTypes();
  }, []);

  return (
    <Screen
      scroll
      leading={<BackButton label={t('common.back')} />}
      title={t('accounts.new')}
      className="px-4"
    >
      <AccountForm
        submitLabel={t('common.save')}
        initial={{
          name: '',
          typeId: null,
          currency: 'UAH',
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
