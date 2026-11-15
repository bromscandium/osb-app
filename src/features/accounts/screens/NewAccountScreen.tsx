import { useRouter } from 'expo-router';
import { useEffect, useRef } from 'react';
import { ensureLookupData } from '@/lib/db/repositories/defaults';
import { useTranslation } from 'react-i18next';

import { Screen } from '@/components/layout/Screen';
import { ArchiveActions } from '@/components/actions/ArchiveActions';
import { useFormattingStore } from '@/store/formatting';
import { AccountForm } from '@/features/accounts/components/AccountForm';
import { createAccount } from '@/lib/db/repositories/accounts';

const NewAccountScreen = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const save = useRef<(() => void) | null>(null);
  const baseCurrency = useFormattingStore((state) => state.baseCurrency);

  useEffect(() => {
    void ensureLookupData();
  }, []);

  return (
    <Screen
      scroll
      back
      title={t('accounts.new')}
      action={
        <ArchiveActions archived={false} onSave={() => save.current?.()} />
      }
    >
      <AccountForm
        actions={false}
        bindSubmit={(run) => {
          save.current = run;
        }}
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
