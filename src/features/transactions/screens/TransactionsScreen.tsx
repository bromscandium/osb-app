import { useRouter } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SectionList, View } from 'react-native';

import { Fab } from '@/components/feedback/Fab';
import { Loader } from '@/components/feedback/Loader';
import { SearchBar } from '@/components/choice/SearchBar';
import { TransactionListRow } from '@/features/transactions/components/TransactionListRow';
import { Screen } from '@/components/layout/Screen';
import { tabTitleKey } from '@/config/tab-config';
import { DrawerButton } from '@/components/navigation/DrawerButton';
import { EmptyState } from '@/components/states/EmptyState';
import { Text } from '@/components/ui/Text';
import {
  activeFilterCount,
  isFilterActive,
  type SearchableRow,
} from '@/features/transactions/domain/filter';
import { useFilterStore } from '@/store/filters';
import { usePreferencesStore } from '@/store/preferences';
import { TransactionFilterSheet } from '@/features/transactions/components/TransactionFilterSheet';
import { groupByDay } from '@/features/transactions/domain/grouping';
import { accountListQuery } from '@/lib/db/repositories/accounts';
import { useLiveData } from '@/hooks/useLiveData';
import { useDebounced } from '@/hooks/useDebounced';
import {
  tagNamesForQuery,
  transactionCountQuery,
  transactionPageQuery,
} from '@/lib/db/repositories/transactions';
import { formatMoney } from '@/lib/money';

const SEARCH_BAR_HEIGHT = 60;
const PAGE_SIZE = 100;

const TransactionsScreen = () => {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const locale = i18n.language;
  const baseCurrency = usePreferencesStore((state) => state.baseCurrency);

  const filter = useFilterStore((state) => state.filter);
  const setFilter = useFilterStore((state) => state.setFilter);
  const patchFilter = useFilterStore((state) => state.patch);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [limit, setLimit] = useState(PAGE_SIZE);
  const canLoadMore = useRef(false);

  const settledFilter = useDebounced(filter);
  const filterKey = JSON.stringify(settledFilter);

  const { data } = useLiveData(
    () => transactionPageQuery({ filter: settledFilter, limit }),
    ['transactions', 'accounts', 'categories', 'payees'],
    [filterKey, limit],
  );

  const { data: totals } = useLiveData(
    () => transactionCountQuery(settledFilter),
    ['transactions', 'accounts', 'categories', 'payees'],
    [filterKey],
  );

  const pageIds = useMemo(() => (data ?? []).map((row) => row.id), [data]);
  const idsKey = pageIds.join(',');

  const { data: tagRows } = useLiveData(
    () => tagNamesForQuery(pageIds),
    ['transaction_tags', 'tags'],
    [idsKey],
  );

  const tagsByTransaction = useMemo(() => {
    const grouped = new Map<string, string[]>();

    for (const row of tagRows ?? []) {
      const names = grouped.get(row.transactionId) ?? [];
      names.push(row.name);
      grouped.set(row.transactionId, names);
    }

    return grouped;
  }, [tagRows]);

  const { data: accountRows } = useLiveData(
    () => accountListQuery,
    ['accounts'],
  );

  const accountNames = useMemo(
    () => new Map((accountRows ?? []).map((row) => [row.id, row.name])),
    [accountRows],
  );

  const visible = useMemo<SearchableRow[]>(
    () =>
      (data ?? []).map((row) => ({
        ...row,
        tagNames: tagsByTransaction.get(row.id) ?? [],
      })),
    [data, tagsByTransaction],
  );

  const total = totals?.[0]?.total ?? 0;

  const sections = useMemo(() => groupByDay(visible), [visible]);

  const [seenFilter, setSeenFilter] = useState(settledFilter);
  if (seenFilter !== settledFilter) {
    setSeenFilter(settledFilter);
    setLimit(PAGE_SIZE);
  }

  const filterCount = activeFilterCount(filter);
  const searching = isFilterActive(filter);

  const dayFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(locale, {
        weekday: 'short',
        day: 'numeric',
        month: 'long',
      }),
    [locale],
  );

  const formatDay = (day: string) =>
    dayFormatter.format(new Date(`${day}T00:00:00`));

  return (
    <Screen
      edges={{ bottom: false }}
      leading={<DrawerButton label={t('common.menu')} />}
      title={t(tabTitleKey('index'))}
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
          contentContainerStyle={{ paddingBottom: SEARCH_BAR_HEIGHT + 96 }}
          contentContainerClassName="px-4"
          stickySectionHeadersEnabled={false}
          initialNumToRender={12}
          maxToRenderPerBatch={12}
          windowSize={7}
          removeClippedSubviews
          onEndReachedThreshold={0.4}
          onMomentumScrollBegin={() => {
            canLoadMore.current = true;
          }}
          onEndReached={() => {
            // Without this gate the list keeps calling back while it settles,
            // growing the window until the app runs out of memory.
            if (!canLoadMore.current) return;
            if (visible.length >= total) return;

            canLoadMore.current = false;
            setLimit((current) => current + PAGE_SIZE);
          }}
          ListFooterComponent={
            total > visible.length ? (
              <View className="items-center py-4">
                <Loader size={28} />
              </View>
            ) : null
          }
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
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
            <TransactionListRow
              row={item}
              locale={locale}
              baseCurrency={baseCurrency}
              tagNames={item.tagNames}
              counterAccountName={accountNames.get(item.counterAccountId ?? '')}
              onPress={() => router.push(`/transaction/${item.id}`)}
            />
          )}
        />
      )}

      <Fab
        icon="Plus"
        label={t('transactions.new')}
        onPress={() => router.push('/transaction/new')}
      />

      <SearchBar
        value={filter.query}
        placeholder={t('transactions.search')}
        filterCount={filterCount}
        filterLabel={t('transactions.filters')}
        clearLabel={t('common.close')}
        onChange={(query) => patchFilter({ query })}
        onOpenFilters={() => setFiltersOpen(true)}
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
