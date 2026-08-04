import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, SectionList, View } from 'react-native';

import { CustomEntityBadge } from '@/components/customs/CustomEntityBadge';
import { CustomFab } from '@/components/customs/CustomFab';
import { Screen } from '@/components/layout/screen';
import { DASHBOARD_TITLE_KEY } from '@/features/navigation/tab-config';
import { DrawerButton } from '@/components/navigation/DrawerButton';
import { EmptyState } from '@/components/states/empty-state';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { accountBalance, netWorth } from '@/features/accounts/balance';
import { accountListQuery } from '@/features/accounts/queries';
import { formatMoney } from '@/lib/money';
import type { AccountGroup } from '@/lib/db';

const GROUP_LABELS = {
  asset: 'accounts.assets',
  liability: 'accounts.liabilities',
  unaccounted: 'accounts.unaccounted',
} as const;

const AccountsScreen = () => {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const locale = i18n.language;
  const { data } = useLiveQuery(accountListQuery);

  const rows = useMemo(
    () =>
      (data ?? [])
        .filter((account) => !account.archived)
        .map((account) => ({
          ...account,
          balance: accountBalance({
            accountId: account.id,
            openingBalance: account.openingBalance,
            outgoing: account.outgoing,
            incoming: account.incoming,
          }),
        })),
    [data],
  );

  const totals = useMemo(
    () =>
      netWorth(
        rows.map((row) => ({
          group: row.group ?? 'unaccounted',
          balance: row.balance,
          fxRate: 1,
        })),
      ),
    [rows],
  );

  const sections = useMemo(() => {
    const groups: AccountGroup[] = ['asset', 'liability', 'unaccounted'];

    return groups
      .map((group) => ({
        key: group,
        title: t(GROUP_LABELS[group]),
        data: rows.filter((row) => (row.group ?? 'unaccounted') === group),
      }))
      .filter((section) => section.data.length > 0);
  }, [rows, t]);

  return (
    <Screen
      edges={{ bottom: false }}
      leading={<DrawerButton label={t('common.menu')} />}
      title={t(DASHBOARD_TITLE_KEY)}
    >
      {rows.length === 0 ? (
        <EmptyState
          icon="Wallet"
          title={t('accounts.empty')}
          hint={t('accounts.emptyHint')}
        />
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(item) => item.id}
          contentContainerClassName="px-4 pb-28"
          stickySectionHeadersEnabled={false}
          ListHeaderComponent={
            <Card className="mb-2 mt-2">
              <Text variant="label" tone="muted">
                {t('accounts.netWorth')}
              </Text>
              <Text variant="title">
                {formatMoney(totals.total, 'UAH', { locale })}
              </Text>
              <View className="mt-1 flex-row gap-4">
                <Text variant="caption">
                  {t('accounts.assets')}:{' '}
                  {formatMoney(totals.assets, 'UAH', { locale })}
                </Text>
                <Text variant="caption">
                  {t('accounts.liabilities')}:{' '}
                  {formatMoney(totals.liabilities, 'UAH', { locale })}
                </Text>
              </View>
            </Card>
          }
          renderSectionHeader={({ section }) => (
            <Text
              variant="label"
              tone="muted"
              className="bg-background pb-1 pt-4"
            >
              {String(section.title)}
            </Text>
          )}
          renderItem={({ item }) => (
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push(`/account/${item.id}`)}
              className="flex-row items-center gap-3 border-b border-border py-3 active:opacity-70"
            >
              <CustomEntityBadge
                name={item.name}
                icon={item.icon}
                color={item.color}
                fallback="Wallet"
              />
              <View className="flex-1">
                <Text numberOfLines={1}>{item.name}</Text>
                <Text variant="caption">{item.typeName ?? ''}</Text>
              </View>
              <Text>
                {formatMoney(item.balance, item.currency, { locale })}
              </Text>
            </Pressable>
          )}
        />
      )}

      <CustomFab
        icon="Plus"
        label={t('accounts.new')}
        onPress={() => router.push('/account/new')}
      />
    </Screen>
  );
};

export default AccountsScreen;
