import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, View } from 'react-native';

import { asIconName } from '@/components/icons/names';
import { Screen } from '@/components/layout/screen';
import { Button } from '@/components/ui/button';
import { useFilterStore } from '@/store/filters';
import { EmptyState } from '@/components/states/empty-state';
import { AccountForm } from '@/features/accounts/AccountForm';
import {
  archiveAccount,
  restoreAccount,
  findAccount,
  updateAccount,
} from '@/features/accounts/queries';
import { fromMicros, microsFromRaw } from '@/lib/money';
import { useTheme } from '@/lib/theme';

const AccountDetailScreen = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const patchFilter = useFilterStore((state) => state.patch);
  const theme = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();

  const { data, isPending } = useQuery({
    queryKey: ['account', id],
    queryFn: () => findAccount(id),
  });

  if (isPending) {
    return (
      <Screen>
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color={theme.primary} />
        </View>
      </Screen>
    );
  }

  if (!data) {
    return (
      <Screen back title={t('accounts.edit')}>
        <EmptyState icon="Wallet" title={t('accounts.notFound')} />
      </Screen>
    );
  }

  return (
    <Screen scroll back title={t('accounts.edit')} className="px-4">
      <Button
        variant="outline"
        label={t('common.viewTransactions')}
        onPress={() => {
          patchFilter({ accountIds: [data.id] });
          router.push('/');
        }}
      />

      <AccountForm
        submitLabel={t('common.save')}
        initial={{
          archived: Boolean(data.archived),
          name: data.name,
          typeId: data.typeId,
          currency: data.currency,
          openingBalance: fromMicros(
            microsFromRaw(data.openingBalance),
          ).toFixed(2),
          hidden: data.hidden,
          icon: asIconName(data.icon),
          color: data.color,
        }}
        onSubmit={async (values) => {
          await updateAccount(data.id, values);
          router.back();
        }}
        onRestore={async () => {
          await restoreAccount(data.id);
          router.back();
        }}
        onArchive={async () => {
          await archiveAccount(data.id);
          router.back();
        }}
      />
    </Screen>
  );
};

export default AccountDetailScreen;
