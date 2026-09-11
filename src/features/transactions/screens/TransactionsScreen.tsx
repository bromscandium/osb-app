import { useFocusEffect, useRouter } from 'expo-router';
import { HelpButton } from '@/features/help/components/HelpButton';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useToast } from '@/components/overlays/Toast';
import { Confirm } from '@/components/overlays/Confirm';
import { RefreshControl, View } from 'react-native';

import { ListFooterLoader } from '@/components/feedback/ListFooterLoader';
import { useManualSweep } from '@/features/banks/hooks/useManualSweep';
import { useTheme } from '@/lib/theme';
import { SearchBar } from '@/components/choice/SearchBar';
import { TransactionAmount } from '@/features/transactions/components/TransactionAmount';
import { TransactionListRow } from '@/features/transactions/components/TransactionListRow';
import { DraftChip } from '@/features/transactions/components/DraftChip';
import { ScreenSectionList } from '@/components/layout/ScreenList';
import { Screen } from '@/components/layout/Screen';
import { tabTitleKey } from '@/config/tab-config';
import { AssistantButton } from '@/components/navigation/AssistantButton';
import { FolderChips } from '@/components/navigation/FolderChips';
import { Loader } from '@/components/feedback/Loader';
import { EmptyState } from '@/components/states/EmptyState';
import { Text } from '@/components/ui/Text';
import {
  activeFilterCount,
  isFilterActive,
} from '@/features/transactions/domain/filter';
import { useFilterStore } from '@/store/filters';
import { useLiveData } from '@/hooks/useLiveData';
import { asOneChange } from '@/lib/db/changes';
import { useTransactionPage } from '../hooks/useTransactionPage';
import { SelectionActions, SelectionCount } from '../components/Selection';
import { choosing, isChosen, toggled, withAll } from '../domain/selection';
import {
  deleteTransaction,
  draftCountQuery,
  duplicateTransaction,
  setTransactionStatus,
} from '@/lib/db/repositories/transactions';
import { useFormattingStore } from '@/store/formatting';
import { TransactionFilterSheet } from '@/features/transactions/components/TransactionFilterSheet';
import { prefetchRow } from '@/features/transactions/domain/held-row';
import { groupByDay } from '@/features/transactions/domain/grouping';
import { mergeSplits } from '@/features/transactions/domain/merge-splits';

const PAGE_SIZE = 100;

const TransactionsScreen = () => {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const locale = i18n.language;
  const baseCurrency = useFormattingStore((state) => state.baseCurrency);
  const theme = useTheme();
  const { syncing, sync } = useManualSweep();

  const filter = useFilterStore((state) => state.filter);
  const setFilter = useFilterStore((state) => state.setFilter);
  const patchFilter = useFilterStore((state) => state.patch);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const toast = useToast();
  const [picked, setChosen] = useState<string[]>([]);
  const [working, setWorking] = useState(false);
  const [removing, setRemoving] = useState(false);

  const { data: drafts } = useLiveData(
    () => draftCountQuery(),
    ['transactions'],
  );

  const act = async (
    task: (id: string) => Promise<unknown>,
    done: string,
    only: readonly string[] = chosen,
  ) => {
    setWorking(true);

    try {
      await asOneChange(async () => {
        for (const id of only) await task(id);
      });

      toast(done, 'success');
      setChosen([]);
    } finally {
      setWorking(false);
    }
  };
  const canLoadMore = useRef(false);
  const chosenRef = useRef(picked);

  useEffect(() => {
    chosenRef.current = picked;
  }, [picked]);

  const openRow = useCallback(
    (id: string) => {
      if (choosing(chosenRef.current)) {
        setChosen(toggled(chosenRef.current, id));
        return;
      }

      prefetchRow(id);
      router.push(`/transaction/${id}`);
    },
    [router],
  );

  useFocusEffect(
    useCallback(
      () => () => {
        setChosen([]);
      },
      [],
    ),
  );

  const pickRow = useCallback((id: string) => {
    setChosen(toggled(chosenRef.current, id));
  }, []);

  const {
    rows: visible,
    loading,
    total,
    accountNames,
    accountsById,
    showMore,
  } = useTransactionPage(filter, PAGE_SIZE);

  const chosen = picked.filter((id) => visible.some((row) => row.id === id));

  const chosenDrafts = visible
    .filter((row) => row.status === 'draft' && chosen.includes(row.id))
    .map((row) => row.id);

  const rows = useMemo(
    () =>
      mergeSplits(visible).map((held) => ({
        ...held.row,
        splitParts: held.parts,
        splitCategories: held.categories,
      })),
    [visible],
  );

  const sections = useMemo(
    () => groupByDay(rows, baseCurrency),
    [rows, baseCurrency],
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
      leading={<AssistantButton />}
      title={t(tabTitleKey('index'))}
      action={
        choosing(chosen) ? (
          <SelectionActions
            busy={working}
            onSelectAll={() =>
              setChosen(
                withAll(
                  chosen,
                  visible.map((row) => row.id),
                ),
              )
            }
            onAccept={
              chosenDrafts.length === 0
                ? null
                : () =>
                    void act(
                      (id) => setTransactionStatus(id, 'accepted'),
                      t('transactions.acceptedChosen'),
                      chosenDrafts,
                    )
            }
            onDuplicate={() =>
              void act(
                (id) =>
                  duplicateTransaction(id, t('transactions.duplicateMark')),
                t('transactions.duplicated'),
              )
            }
            onDelete={() => setRemoving(true)}
            onClear={() => setChosen([])}
          />
        ) : (
          <View className="flex-row items-center gap-2">
            <HelpButton section="money" />

            <DraftChip
              count={drafts?.[0]?.total ?? 0}
              showing={filter.statuses.includes('draft')}
              onPress={() =>
                patchFilter({
                  statuses: filter.statuses.includes('draft') ? [] : ['draft'],
                })
              }
            />
          </View>
        )
      }
      headerBelow={
        choosing(chosen) ? (
          <SelectionCount count={chosen.length} />
        ) : (
          <FolderChips />
        )
      }
    >
      {loading ? (
        <View className="flex-1 items-center justify-center">
          <Loader />
        </View>
      ) : sections.length === 0 ? (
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
        <ScreenSectionList
          sections={sections}
          refreshControl={
            <RefreshControl
              refreshing={syncing}
              onRefresh={() => void sync()}
              tintColor={theme.primary}
              colors={[theme.primary]}
            />
          }
          keyExtractor={(item) => item.id}
          initialNumToRender={12}
          maxToRenderPerBatch={12}
          windowSize={7}
          removeClippedSubviews
          onEndReachedThreshold={0.4}
          onMomentumScrollBegin={() => {
            canLoadMore.current = true;
          }}
          onEndReached={() => {
            if (!canLoadMore.current) return;
            if (visible.length >= total) return;

            canLoadMore.current = false;
            showMore();
          }}
          ListFooterComponent={
            <ListFooterLoader visible={total > visible.length} />
          }
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          renderSectionHeader={({ section }) => (
            <View className="flex-row items-center justify-between border-b border-t border-border bg-background py-3">
              <View>
                <Text variant="heading">{formatDay(section.date)}</Text>
                <Text variant="caption">
                  {t('tags.usage', { count: section.count })}
                </Text>
              </View>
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
              chosen={isChosen(chosen, item.id)}
              counterAccountName={accountNames.get(item.counterAccountId ?? '')}
              fromAccount={accountsById.get(item.accountId ?? '') ?? null}
              toAccount={accountsById.get(item.counterAccountId ?? '') ?? null}
              onPress={openRow}
              onLongPress={pickRow}
            />
          )}
        />
      )}

      <SearchBar
        value={filter.query}
        placeholder={t('transactions.search')}
        filterCount={filterCount}
        filterLabel={t('transactions.filters')}
        clearLabel={t('common.close')}
        createLabel={t('transactions.new')}
        onChange={(query) => patchFilter({ query })}
        onOpenFilters={() => setFiltersOpen(true)}
        onCreate={() => router.push('/transaction/new')}
      />

      <TransactionFilterSheet
        visible={filtersOpen}
        filter={filter}
        onChange={setFilter}
        onClose={() => setFiltersOpen(false)}
      />

      <Confirm
        visible={removing}
        title={t('transactions.deleteChosen', { count: chosen.length })}
        confirmLabel={t('common.delete')}
        cancelLabel={t('common.cancel')}
        destructive
        onCancel={() => setRemoving(false)}
        onConfirm={async () => {
          setRemoving(false);
          await act(deleteTransaction, t('transactions.deleted'));
        }}
      />
    </Screen>
  );
};

export default TransactionsScreen;
