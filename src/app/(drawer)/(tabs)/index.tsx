import { useRouter } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SectionList, View } from 'react-native';

import { CustomFab } from '@/components/customs/CustomFab';
import { CustomLoader } from '@/components/customs/CustomLoader';
import { CustomSearchBar } from '@/components/customs/CustomSearchBar';
import { CustomTransactionRow } from '@/components/customs/CustomTransactionRow';
import { Screen } from '@/components/layout/screen';
import { tabTitleKey } from '@/features/navigation/tab-config';
import { DrawerButton } from '@/components/navigation/DrawerButton';
import { EmptyState } from '@/components/states/empty-state';
import { Text } from '@/components/ui/text';
import {
  activeFilterCount,
  applyFilter,
  isFilterActive,
  type SearchableRow,
} from '@/features/transactions/filter';
import { useFilterStore } from '@/store/filters';
import { usePreferencesStore } from '@/store/preferences';
import { TransactionFilterSheet } from '@/features/transactions/TransactionFilterSheet';
import { groupByDay } from '@/features/transactions/grouping';
import { accountListQuery } from '@/features/accounts/queries';
import { useLiveData } from '@/lib/db/live';
import { useDebounced } from '@/lib/use-debounced';
import { transactionListQuery } from '@/features/transactions/queries';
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

  const { data } = useLiveData(
    () => transactionListQuery,
    ['transactions', 'transaction_tags', 'accounts', 'categories', 'payees'],
  );

  const { data: accountRows } = useLiveData(
    () => accountListQuery,
    ['accounts'],
  );

  const accountNames = useMemo(
    () => new Map((accountRows ?? []).map((row) => [row.id, row.name])),
    [accountRows],
  );

  const rows = useMemo<SearchableRow[]>(
    () =>
      (data ?? []).map((row) => ({
        ...row,
        tagNames: row.tagNames ? row.tagNames.split(',') : [],
      })),
    [data],
  );

  const settledFilter = useDebounced(filter);

  const filtered = useMemo(
    () => applyFilter(rows, settledFilter),
    [rows, settledFilter],
  );

  const visible = useMemo(() => filtered.slice(0, limit), [filtered, limit]);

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
            if (visible.length >= filtered.length) return;

            canLoadMore.current = false;
            setLimit((current) => current + PAGE_SIZE);
          }}
          ListFooterComponent={
            filtered.length > visible.length ? (
              <View className="items-center py-4">
                <CustomLoader size={28} />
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
            <CustomTransactionRow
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

      <CustomFab
        icon="Plus"
        label={t('transactions.new')}
        onPress={() => router.push('/transaction/new')}
      />

      <CustomSearchBar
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
