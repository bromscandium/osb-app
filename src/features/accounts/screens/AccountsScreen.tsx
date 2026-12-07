import { useRouter } from 'expo-router';
import { useSettled } from '@/hooks/useSettled';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Press } from '@/components/ui/Press';
import { groupByType, withTotals } from '../domain/grouping';
import { rateBetween } from '@/features/rates/domain/api';
import { useRatesStore } from '@/store/rates';
import { useFormattingStore } from '@/store/formatting';
import { View } from 'react-native';

import { HeaderActions } from '@/components/navigation/HeaderActions';
import { FadeIn } from '@/components/motion/FadeIn';
import { EntityBadge } from '@/components/rows/EntityBadge';
import { ScreenSectionList } from '@/components/layout/ScreenList';
import { Screen } from '@/components/layout/Screen';

import { EmptyState } from '@/components/states/EmptyState';
import { LoadingState } from '@/components/states/LoadingState';
import { NetWorthHeader } from '@/features/accounts/components/NetWorthHeader';
import { Text } from '@/components/ui/Text';
import { accountBalance, netWorth } from '@/features/accounts/domain/balance';
import { balanceTone } from '@/features/accounts/domain/balance-tone';
import { accountListQuery } from '@/lib/db/repositories/accounts';
import { useLiveData } from '@/hooks/useLiveData';
import { formatUnsigned, microsFromRaw } from '@/lib/money';
import { useTheme } from '@/lib/theme';

const FILL = { flex: 1 } as const;
const HIDDEN = { flex: 1, opacity: 0 } as const;
const COVER = {
  position: 'absolute',
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
} as const;

const GROUP_LABELS = {
  asset: 'accounts.assets',
  liability: 'accounts.liabilities',
  unaccounted: 'accounts.unaccounted',
} as const;

const AccountsScreen = () => {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const [showArchived, setShowArchived] = useState(false);
  const baseCurrency = useFormattingStore((state) => state.baseCurrency);
  const table = useRatesStore((state) => state.table);
  const router = useRouter();
  const locale = i18n.language;
  const settled = useSettled();
  const [drawnFor, setDrawnFor] = useState<boolean | null>(null);
  const drawn = drawnFor === showArchived;

  const { data } = useLiveData(
    () => accountListQuery(),
    ['accounts', 'account_types', 'transactions'],
    [],
    { enabled: settled },
  );

  const rows = useMemo(
    () =>
      (data ?? [])
        .filter((account) => Boolean(account.archived) === showArchived)
        .map((account) => ({
          ...account,
          balance: accountBalance({
            openingBalance: account.openingBalance,
            movement: account.movement,
            counterMovement: account.counterMovement,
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
      back
      title={t('tabs.accounts')}
      action={
        <HeaderActions
          items={[
            {
              key: 'types',
              icon: 'Shapes',
              sf: 'square.grid.2x2',
              label: t('accounts.typeTitle'),
              tone: theme.mutedForeground,
              onPress: () => router.push('/account-types'),
            },
            {
              key: 'archived',
              icon: 'Archive',
              sf: 'archivebox',
              label: t('common.archived'),
              tone: showArchived ? theme.primary : theme.mutedForeground,
              selected: showArchived,
              onPress: () => setShowArchived((current) => !current),
            },
            {
              key: 'new',
              icon: 'Plus',
              sf: 'plus',
              label: t('accounts.new'),
              tone: theme.primary,
              onPress: () => router.push('/account/new'),
            },
          ]}
        />
      }
    >
      <FadeIn
        key={showArchived ? 'archived' : 'open'}
        from={0}
        duration={600}
        style={FILL}
      >
        {data === undefined ? (
          <LoadingState />
        ) : rows.length === 0 ? (
          <EmptyState
            icon="Wallet"
            title={t('accounts.empty')}
            hint={t('accounts.emptyHint')}
          />
        ) : (
          <ScreenSectionList
            style={drawn ? FILL : HIDDEN}
            onContentSizeChange={() => setDrawnFor(showArchived)}
            sections={sections}
            keyExtractor={(item) => item.id}
            stickySectionHeadersEnabled={false}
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
              <Press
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
              </Press>
            )}
          />
        )}

        {data !== undefined && rows.length > 0 && !drawn ? (
          <View style={COVER}>
            <LoadingState />
          </View>
        ) : null}
      </FadeIn>
    </Screen>
  );
};

export default AccountsScreen;
