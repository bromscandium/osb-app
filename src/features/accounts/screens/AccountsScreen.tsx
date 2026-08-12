import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { groupByType } from '../domain/grouping';
import { rateBetween } from '@/features/rates/domain/api';
import { useRatesStore } from '@/store/rates';
import { useFormattingStore } from '@/store/formatting';
import { Pressable, SectionList, View } from 'react-native';

import { Icon } from '@/components/icons/Icon';
import { EntityBadge } from '@/components/rows/EntityBadge';
import { Fab } from '@/components/feedback/Fab';
import { Screen } from '@/components/layout/Screen';
import { DrawerButton } from '@/components/navigation/DrawerButton';
import { EmptyState } from '@/components/states/EmptyState';
import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { accountBalance, netWorth } from '@/features/accounts/domain/balance';
import { accountListQuery } from '@/lib/db/repositories/accounts';
import { useLiveData } from '@/hooks/useLiveData';
import { formatMoney } from '@/lib/money';
import { useTheme } from '@/lib/theme';
import { LAYOUT, SPACE } from '@/config/spacing';
import { useListBottomSpace } from '@/hooks/useListBottomSpace';

const GROUP_LABELS = {
  asset: 'accounts.assets',
  liability: 'accounts.liabilities',
  unaccounted: 'accounts.unaccounted',
} as const;

const AccountsScreen = () => {
  const { t, i18n } = useTranslation();
  const bottomSpace = useListBottomSpace();
  const theme = useTheme();
  const [showArchived, setShowArchived] = useState(false);
  const baseCurrency = useFormattingStore((state) => state.baseCurrency);
  const table = useRatesStore((state) => state.table);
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
            outgoingInBase: account.outgoingInBase,
            incoming: account.incoming,
            incomingInBase: account.incomingInBase,
            baseToAccount: rateBetween(baseCurrency, account.currency, table),
          }),
        })),
    [data, showArchived, baseCurrency, table],
  );

  const totals = useMemo(
    () =>
      netWorth(
        rows.map((row) => ({
          group: row.group ?? 'unaccounted',
          balance: row.balance,
          fxRate: rateBetween(row.currency, baseCurrency, table),
        })),
      ),
    [rows, baseCurrency, table],
  );

  const sections = useMemo(
    () => groupByType(rows, (group) => t(GROUP_LABELS[group])),
    [rows, t],
  );

  return (
    <Screen
      padded={false}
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
          style={{ marginBottom: bottomSpace }}
          contentContainerStyle={{ paddingHorizontal: SPACE.screenX }}
          stickySectionHeadersEnabled
          ListHeaderComponent={
            <Card className="mb-2 mt-2">
              <Text variant="label" tone="muted">
                {t('accounts.netWorth')}
              </Text>
              <Text variant="title">
                {formatMoney(totals.total, baseCurrency, { locale })}
              </Text>
              <View className="mt-1 flex-row flex-wrap gap-x-4 gap-y-1">
                <Text variant="caption" className="shrink">
                  {t('accounts.assets')}:{' '}
                  {formatMoney(totals.assets, baseCurrency, { locale })}
                </Text>
                <Text variant="caption" className="shrink">
                  {t('accounts.liabilities')}:{' '}
                  {formatMoney(totals.liabilities, baseCurrency, { locale })}
                </Text>
              </View>
            </Card>
          }
          renderSectionHeader={({ section }) => (
            <View
              className={`flex-row items-center bg-background pb-2 pt-5 ${LAYOUT.inlineGap}`}
            >
              <EntityBadge
                name={String(section.title)}
                icon={section.icon}
                color={null}
                fallback="Wallet"
                size={34}
              />
              <View className="flex-1">
                <Text variant="label">{String(section.title)}</Text>
                <Text variant="caption">{t(GROUP_LABELS[section.group])}</Text>
              </View>
            </View>
          )}
          renderItem={({ item }) => (
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push(`/account/${item.id}`)}
              className="flex-row items-center gap-3 border-b border-border py-3 active:opacity-70"
            >
              <EntityBadge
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

      <Fab
        icon="Plus"
        label={t('accounts.new')}
        onPress={() => router.push('/account/new')}
      />
    </Screen>
  );
};

export default AccountsScreen;
