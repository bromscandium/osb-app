import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { groupByType, withTotals } from '../domain/grouping';
import { rateBetween } from '@/features/rates/domain/api';
import { useRatesStore } from '@/store/rates';
import { useFormattingStore } from '@/store/formatting';
import { Pressable, View } from 'react-native';

import { Icon } from '@/components/icons/Icon';
import { FadeIn } from '@/components/motion/FadeIn';
import { EntityBadge } from '@/components/rows/EntityBadge';
import { ScreenSectionList } from '@/components/layout/ScreenList';
import { SearchBar } from '@/components/choice/SearchBar';
import { Screen } from '@/components/layout/Screen';
import { DrawerButton } from '@/components/navigation/DrawerButton';
import { EmptyState } from '@/components/states/EmptyState';
import { NetWorthHeader } from '@/features/accounts/components/NetWorthHeader';
import { Text } from '@/components/ui/Text';
import { accountBalance, netWorth } from '@/features/accounts/domain/balance';
import { balanceTone } from '@/features/accounts/domain/balance-tone';
import { accountListQuery } from '@/lib/db/repositories/accounts';
import { useLiveData } from '@/hooks/useLiveData';
import { formatUnsigned, microsFromRaw } from '@/lib/money';
import { useTheme } from '@/lib/theme';

const FILL = { flex: 1 } as const;

const GROUP_LABELS = {
  asset: 'accounts.assets',
  liability: 'accounts.liabilities',
  unaccounted: 'accounts.unaccounted',
} as const;

const AccountsScreen = () => {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const [showArchived, setShowArchived] = useState(false);
  const [query, setQuery] = useState('');
  const baseCurrency = useFormattingStore((state) => state.baseCurrency);
  const table = useRatesStore((state) => state.table);
  const router = useRouter();
  const locale = i18n.language;
  const { data } = useLiveData(
    () => accountListQuery(),
    ['accounts', 'account_types', 'transactions'],
  );

  const rows = useMemo(
    () =>
      (data ?? [])
        .filter((account) => Boolean(account.archived) === showArchived)
        .filter((account) => {
          const needle = query.trim().toLowerCase();
          if (!needle) return true;

          return `${account.name} ${account.typeName ?? ''} ${account.currency}`
            .toLowerCase()
            .includes(needle);
        })
        .map((account) => ({
          ...account,
          balance: accountBalance({
            openingBalance: account.openingBalance,
            movement: account.movement,
            counterMovement: account.counterMovement,
          }),
        })),
    [data, showArchived, query],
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

  const groupTotals = useMemo(
    () =>
      new Map(
        withTotals(sections, (row) =>
          Math.round(
            row.balance * rateBetween(row.currency, baseCurrency, table),
          ),
        ).map((entry) => [entry.section.key, entry.total]),
      ),
    [sections, baseCurrency, table],
  );

  return (
    <Screen
      padded={false}
      leading={<DrawerButton label={t('common.menu')} />}
      title={t('tabs.accounts')}
      action={
        <View className="flex-row items-center">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('accounts.typeTitle')}
            onPress={() => router.push('/account-types')}
            className="h-11 w-11 items-center justify-center rounded-lg active:opacity-70"
          >
            <Icon name="Shapes" size={20} color={theme.mutedForeground} />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('cashFlow.title')}
            onPress={() => router.push('/cash-flow')}
            className="h-11 w-11 items-center justify-center rounded-lg active:opacity-70"
          >
            <Icon
              name="ArrowLeftRight"
              size={20}
              color={theme.mutedForeground}
            />
          </Pressable>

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
        </View>
      }
    >
      <FadeIn key={showArchived ? 'archived' : 'open'} from={0} style={FILL}>
        {rows.length === 0 ? (
          <EmptyState
            icon="Wallet"
            title={t('accounts.empty')}
            hint={t('accounts.emptyHint')}
          />
        ) : (
          <ScreenSectionList
            sections={sections}
            keyExtractor={(item) => item.id}
            stickySectionHeadersEnabled
            ListHeaderComponent={
              <NetWorthHeader
                label={t('accounts.netWorth')}
                total={totals.total}
                currency={baseCurrency}
                locale={locale}
                groups={sections.map((section) => ({
                  key: section.key,
                  title: String(section.title),
                  icon: section.icon,
                  total: groupTotals.get(section.key) ?? 0,
                }))}
              />
            }
            renderSectionHeader={({ section }) => (
              <View className="flex-row items-center gap-3 bg-background pb-2 pt-5">
                <EntityBadge
                  name={String(section.title)}
                  icon={section.icon}
                  color={null}
                  fallback="Wallet"
                />
                <View className="flex-1">
                  <Text variant="label">{String(section.title)}</Text>
                  <Text variant="caption">
                    {t(GROUP_LABELS[section.group])}
                  </Text>
                </View>
                <Text
                  variant="label"
                  tone={balanceTone(
                    microsFromRaw(groupTotals.get(section.key) ?? 0),
                  )}
                >
                  {formatUnsigned(
                    microsFromRaw(groupTotals.get(section.key) ?? 0),
                    baseCurrency,
                    { locale },
                  )}
                </Text>
              </View>
            )}
            renderItem={({ item }) => (
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push(`/account/${item.id}`)}
                className="flex-row items-center gap-3 border-b border-border py-3 pl-4 active:opacity-70"
              >
                <EntityBadge
                  name={item.name}
                  icon={item.icon}
                  color={item.color}
                  fallback="Wallet"
                />
                <View className="flex-1">
                  <Text numberOfLines={1}>{item.name}</Text>
                </View>
                <Text tone={balanceTone(item.balance)}>
                  {formatUnsigned(item.balance, item.currency, { locale })}
                </Text>
              </Pressable>
            )}
          />
        )}
      </FadeIn>

      <SearchBar
        value={query}
        placeholder={t('common.search')}
        clearLabel={t('common.close')}
        createLabel={t('accounts.new')}
        onChange={setQuery}
        onCreate={() => router.push('/account/new')}
      />
    </Screen>
  );
};

export default AccountsScreen;
