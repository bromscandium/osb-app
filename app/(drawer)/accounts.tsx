import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, SectionList, View } from 'react-native';

import { Icon } from '@/components/icons/icon';
import { CustomEntityBadge } from '@/components/customs/CustomEntityBadge';
import { CustomFab } from '@/components/customs/CustomFab';
import { Screen } from '@/components/layout/screen';
import { DrawerButton } from '@/components/navigation/DrawerButton';
import { EmptyState } from '@/components/states/empty-state';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { accountBalance, netWorth } from '@/features/accounts/balance';
import { accountListQuery } from '@/features/accounts/queries';
import { useLiveData } from '@/lib/db/live';
import { formatMoney } from '@/lib/money';
import { useTheme } from '@/lib/theme';
import type { AccountGroup } from '@/lib/db';

const GROUP_LABELS = {
  asset: 'accounts.assets',
  liability: 'accounts.liabilities',
  unaccounted: 'accounts.unaccounted',
} as const;

const AccountsScreen = () => {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const [showArchived, setShowArchived] = useState(false);
  const router = useRouter();
  const locale = i18n.language;
  const { data } = useLiveData(
    () => accountListQuery,
    ['accounts', 'account_types', 'transactions'],
  );

  const rows = useMemo(
    () =>
      (data ?? [])
        .filter((account) => Boolean(account.archived) === showArchived)
        .map((account) => ({
          ...account,
          balance: accountBalance({
            accountId: account.id,
            openingBalance: account.openingBalance,
            outgoing: account.outgoing,
            incoming: account.incoming,
          }),
        })),
    [data, showArchived],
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
    const byType = new Map<string, typeof rows>();

    for (const group of groups) {
      for (const row of rows) {
        if ((row.group ?? 'unaccounted') !== group) continue;

        const key = `${group}:${row.typeName ?? t(GROUP_LABELS[group])}`;
        byType.set(key, [...(byType.get(key) ?? []), row]);
      }
    }

    return [...byType.entries()].map(([key, data]) => ({
      key,
      title: key.slice(key.indexOf(':') + 1),
      group: key.slice(0, key.indexOf(':')) as AccountGroup,
      data,
    }));
  }, [rows, t]);

  return (
    <Screen
      leading={<DrawerButton label={t('common.menu')} />}
      title={t('tabs.accounts')}
      action={
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.archived')}
          accessibilityState={{ selected: showArchived }}
          onPress={() => setShowArchived((current) => !current)}
          className="h-11 w-11 items-center justify-center rounded-lg active:opacity-70"
        >
          <Icon
            name="Archive"
            size={20}
            color={showArchived ? theme.primary : theme.mutedForeground}
          />
        </Pressable>
      }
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
            <View className="flex-row items-baseline gap-2 bg-background pb-1 pt-5">
              <Text variant="label">{String(section.title)}</Text>
              <Text variant="caption">{t(GROUP_LABELS[section.group])}</Text>
            </View>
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
