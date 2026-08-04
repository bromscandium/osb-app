import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, View } from 'react-native';

import { asIconName } from '@/components/icons/names';
import { Screen } from '@/components/layout/screen';
import { BackButton } from '@/components/navigation/BackButton';
import { EmptyState } from '@/components/states/empty-state';
import { AccountForm } from '@/features/accounts/AccountForm';
import {
  archiveAccount,
  findAccount,
  updateAccount,
} from '@/features/accounts/queries';
import { fromMicros, microsFromRaw } from '@/lib/money';
import { useTheme } from '@/lib/theme';

const AccountDetailScreen = () => {
  const { t } = useTranslation();
  const router = useRouter();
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
      <Screen
        leading={<BackButton label={t('common.back')} />}
        title={t('accounts.edit')}
      >
        <EmptyState icon="Wallet" title={t('accounts.notFound')} />
      </Screen>
    );
  }

  return (
    <Screen
      scroll
      leading={<BackButton label={t('common.back')} />}
      title={t('accounts.edit')}
      className="px-4"
    >
      <AccountForm
        submitLabel={t('common.save')}
        initial={{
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
        onArchive={async () => {
          await archiveAccount(data.id);
          router.back();
        }}
      />
    </Screen>
  );
};

export default AccountDetailScreen;
