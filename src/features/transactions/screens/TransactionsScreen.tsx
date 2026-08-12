import { useRouter } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SectionList, View } from 'react-native';

import { Fab } from '@/components/feedback/Fab';
import { Loader } from '@/components/feedback/Loader';
import { SearchBar } from '@/components/choice/SearchBar';
import { TransactionAmount } from '@/features/transactions/components/TransactionAmount';
import { TransactionListRow } from '@/features/transactions/components/TransactionListRow';
import { Screen } from '@/components/layout/Screen';
import { tabTitleKey } from '@/config/tab-config';
import { DrawerButton } from '@/components/navigation/DrawerButton';
import { EmptyState } from '@/components/states/EmptyState';
import { Text } from '@/components/ui/Text';
import {
  activeFilterCount,
  isFilterActive,
} from '@/features/transactions/domain/filter';
import { useFilterStore } from '@/store/filters';
import { useTransactionPage } from '../hooks/useTransactionPage';
import { useFormattingStore } from '@/store/formatting';
import { TransactionFilterSheet } from '@/features/transactions/components/TransactionFilterSheet';
import { groupByDay } from '@/features/transactions/domain/grouping';
import { SPACE } from '@/config/spacing';
import { useListBottomSpace } from '@/hooks/useListBottomSpace';

const PAGE_SIZE = 100;

const TransactionsScreen = () => {
  const { t, i18n } = useTranslation();
  const bottomSpace = useListBottomSpace();
  const router = useRouter();
  const locale = i18n.language;
  const baseCurrency = useFormattingStore((state) => state.baseCurrency);

  const filter = useFilterStore((state) => state.filter);
  const setFilter = useFilterStore((state) => state.setFilter);
  const patchFilter = useFilterStore((state) => state.patch);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const canLoadMore = useRef(false);

  const {
    rows: visible,
    total,
    accountNames,
    showMore,
  } = useTransactionPage(filter, PAGE_SIZE);

  const sections = useMemo(
    () => groupByDay(visible, baseCurrency),
    [visible, baseCurrency],
  );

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
      padded={false}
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
          contentContainerStyle={{
            paddingHorizontal: SPACE.screenX,
            paddingBottom: bottomSpace,
          }}
          scrollIndicatorInsets={{ bottom: bottomSpace }}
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
            showMore();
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
            <View className="flex-row items-center justify-between border-b border-t border-border bg-background pb-2 pt-5">
              <Text variant="label">{formatDay(section.date)}</Text>
              <TransactionAmount
                amount={section.total}
                currency={baseCurrency}
                locale={locale}
                size={13}
              />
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
