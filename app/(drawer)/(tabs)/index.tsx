import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useRouter } from 'expo-router';
import { ListFilter, Search, X } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, SectionList, View } from 'react-native';

import { CustomFab } from '@/components/customs/CustomFab';
import { CustomTransactionRow } from '@/components/customs/CustomTransactionRow';
import { Screen } from '@/components/layout/screen';
import { EmptyState } from '@/components/states/empty-state';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import {
  activeFilterCount,
  applyFilter,
  emptyFilter,
  isFilterActive,
  type SearchableRow,
} from '@/features/transactions/filter';
import { TransactionFilterSheet } from '@/features/transactions/TransactionFilterSheet';
import { groupByDay } from '@/features/transactions/grouping';
import { transactionListQuery } from '@/features/transactions/queries';
import { formatMoney } from '@/lib/money';
import { useTheme } from '@/lib/theme';

const TransactionsScreen = () => {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const theme = useTheme();
  const locale = i18n.language;

  const [filter, setFilter] = useState(emptyFilter);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const { data } = useLiveQuery(transactionListQuery);

  const rows = useMemo<SearchableRow[]>(
    () => (data ?? []).map((row) => ({ ...row, tagNames: [] })),
    [data],
  );

  const filtered = useMemo(() => applyFilter(rows, filter), [rows, filter]);
  const sections = useMemo(() => groupByDay(filtered), [filtered]);

  const filterCount = activeFilterCount(filter);
  const searching = isFilterActive(filter);

  const formatDay = (day: string) =>
    new Intl.DateTimeFormat(locale, {
      weekday: 'short',
      day: 'numeric',
      month: 'long',
    }).format(new Date(`${day}T00:00:00`));

  return (
    <Screen
      edges={{ top: true, bottom: false }}
      title={t('transactions.title')}
      action={
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('transactions.filters')}
          onPress={() => setFiltersOpen(true)}
          className="h-11 flex-row items-center gap-1 rounded-lg border border-border px-3 active:opacity-70"
        >
          <ListFilter
            color={filterCount > 0 ? theme.primary : theme.foreground}
            size={18}
          />
          {filterCount > 0 ? (
            <Text variant="label" className="text-primary">
              {filterCount}
            </Text>
          ) : null}
        </Pressable>
      }
      headerBelow={
        <View className="flex-row items-center gap-2 rounded-lg border border-input bg-background px-3">
          <Search color={theme.mutedForeground} size={18} />
          <Input
            className="h-10 flex-1 border-0 px-0"
            placeholder={t('transactions.search')}
            value={filter.query}
            onChangeText={(query) =>
              setFilter((current) => ({ ...current, query }))
            }
          />
          {filter.query ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('common.cancel')}
              onPress={() =>
                setFilter((current) => ({ ...current, query: '' }))
              }
            >
              <X color={theme.mutedForeground} size={18} />
            </Pressable>
          ) : null}
        </View>
      }
    >
      {sections.length === 0 ? (
        <EmptyState
          icon="Receipt"
          title={
            searching ? t('transactions.noMatches') : t('transactions.empty')
          }
          hint={
            searching
              ? t('transactions.noMatchesHint')
              : t('transactions.emptyHint')
          }
        />
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(item) => item.id}
          contentContainerClassName="px-4 pb-28"
          stickySectionHeadersEnabled={false}
          keyboardShouldPersistTaps="handled"
          renderSectionHeader={({ section }) => (
            <View className="flex-row items-center justify-between bg-background pb-1 pt-4">
              <Text variant="label" tone="muted">
                {formatDay(section.date)}
              </Text>
              <Text variant="caption">
                {formatMoney(section.total, 'UAH', { locale })}
              </Text>
            </View>
          )}
          renderItem={({ item }) => (
            <CustomTransactionRow
              row={item}
              locale={locale}
              onPress={() => router.push(`/transaction/${item.id}`)}
            />
          )}
        />
      )}

      <CustomFab
        icon="Plus"
        label={t('transactions.new')}
        onPress={() => router.push('/transaction/new')}
      />

      <TransactionFilterSheet
        visible={filtersOpen}
        filter={filter}
        onChange={setFilter}
        onClose={() => setFiltersOpen(false)}
      />
    </Screen>
  );
};

export default TransactionsScreen;
