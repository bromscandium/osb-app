import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useToast } from '@/components/overlays/Toast';
import { reasonFor } from '@/lib/errors';
import { Confirm } from '@/components/overlays/Confirm';
import { RefreshControl, View } from 'react-native';

import { ListFooterLoader } from '@/components/feedback/ListFooterLoader';
import { useManualSweep } from '@/features/banks/hooks/useManualSweep';
import { useTheme } from '@/lib/theme';
import { IconButton } from '@/components/ui/IconButton';
import { SearchBar } from '@/components/choice/SearchBar';
import { TransactionAmount } from '@/features/transactions/components/TransactionAmount';
import { TransactionListRow } from '@/features/transactions/components/TransactionListRow';
import { DraftChip } from '@/features/transactions/components/DraftChip';
import { ScreenSectionList } from '@/components/layout/ScreenList';
import { useBottomSpace } from '@/components/navigation/BottomSpace';
import { Screen } from '@/components/layout/Screen';
import { FolderBar } from '@/components/navigation/FolderBar';
import { useFolderChrome } from '@/features/navigation/hooks/useFolderChrome';
import { Loader } from '@/components/feedback/Loader';
import { EmptyState } from '@/components/states/EmptyState';
import { Text } from '@/components/ui/Text';
import {
  activeFilterCount,
  isFilterActive,
  type TransactionFilter,
} from '@/features/transactions/domain/filter';
import { useFilterStore } from '@/store/filters';
import { useLiveData } from '@/hooks/useLiveData';
import { asOneChange } from '@/lib/db/changes';
import { useTransactionPage } from '../hooks/useTransactionPage';
import { useTopSnap } from '../hooks/useTopSnap';
import { SelectionActions } from '../components/Selection';
import { choosing, isChosen, toggled } from '../domain/selection';
import {
  deleteTransaction,
  draftCountQuery,
  draftIdsQuery,
  duplicateTransaction,
  setTransactionStatus,
} from '@/lib/db/repositories/transactions';
import { useFormattingStore } from '@/store/formatting';
import { TransactionFilterSheet } from '@/features/transactions/components/TransactionFilterSheet';
import { prefetchRow } from '@/features/transactions/domain/held-row';
import {
  dayHeading,
  groupByDay,
} from '@/features/transactions/domain/grouping';
import { mergeSplits } from '@/features/transactions/domain/merge-splits';

const PAGE_SIZE = 100;
const OPEN_WAIT_MS = 400;

const settleWithin = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

interface DraftFilterProps {
  drafts: readonly { total: number }[] | undefined;
  statuses: TransactionFilter['statuses'];
  onStatuses: (statuses: TransactionFilter['statuses']) => void;
  onAcceptAll: () => void;
}

const DraftFilter = ({
  drafts,
  statuses,
  onStatuses,
  onAcceptAll,
}: DraftFilterProps) => {
  const { t } = useTranslation();
  const theme = useTheme();
  const showing = statuses.includes('draft');
  const count = drafts?.[0]?.total ?? 0;

  return (
    <View className="flex-row items-center gap-2">
      {showing && count > 0 ? (
        <IconButton
          icon="BadgeCheck"
          label={t('transactions.acceptChosen')}
          tone={theme.income}
          onPress={onAcceptAll}
        />
      ) : null}
      <DraftChip
        count={count}
        showing={showing}
        onPress={() => onStatuses(showing ? [] : ['draft'])}
      />
    </View>
  );
};

const NoTransactions = ({ searching }: { searching: boolean }) => {
  const { t } = useTranslation();

  return (
    <EmptyState
      icon="Receipt"
      title={searching ? t('transactions.noMatches') : t('transactions.empty')}
      hint={
        searching
          ? t('transactions.noMatchesHint')
          : t('transactions.emptyHint')
      }
    />
  );
};

const TransactionsScreen = () => {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const locale = i18n.language;
  const baseCurrency = useFormattingStore((state) => state.baseCurrency);
  const theme = useTheme();
  const bottomSpace = useBottomSpace() ?? 0;
  const { syncing, sync } = useManualSweep();

  const filter = useFilterStore((state) => state.filter);
  const setFilter = useFilterStore((state) => state.setFilter);
  const patchFilter = useFilterStore((state) => state.patch);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const toast = useToast();
  const [picked, setChosen] = useState<string[]>([]);
  const [working, setWorking] = useState(false);
  const [confirming, setConfirming] = useState<
    'delete' | 'duplicate' | 'acceptDrafts' | null
  >(null);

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
    } catch (failure: unknown) {
      toast(reasonFor(failure) ?? String(failure), 'error');
    } finally {
      setWorking(false);
    }
  };
  const canLoadMore = useRef(false);
  const chosenRef = useRef(picked);
  const opening = useRef(false);

  useEffect(() => {
    chosenRef.current = picked;
  }, [picked]);

  const openRow = useCallback(
    (id: string) => {
      if (choosing(chosenRef.current)) {
        setChosen(toggled(chosenRef.current, id));
        return;
      }

      if (opening.current) return;
      opening.current = true;

      void Promise.race([prefetchRow(id), settleWithin(OPEN_WAIT_MS)]).then(
        () => {
          opening.current = false;
          router.push(`/transaction/${id}`);
        },
      );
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

  const { list, onScroll } = useTopSnap(rows);

  const filterCount = activeFilterCount(filter);
  const searching = isFilterActive(filter);

  const formatDay = useMemo(() => dayHeading(locale), [locale]);

  useFolderChrome(
    choosing(chosen) ? (
      <SelectionActions
        busy={working}
        onDuplicate={() => setConfirming('duplicate')}
        onDelete={() => setConfirming('delete')}
        onClear={() => setChosen([])}
      />
    ) : (
      <DraftFilter
        drafts={drafts}
        statuses={filter.statuses}
        onStatuses={(statuses) => patchFilter({ statuses })}
        onAcceptAll={() => setConfirming('acceptDrafts')}
      />
    ),
  );

  return (
    <Screen padded={false} edges={{ top: false, bottom: false }}>
      <FolderBar>
        <SearchBar
          inline
          value={filter.query}
          placeholder={t('transactions.search')}
          clearLabel={t('common.close')}
          filterCount={filterCount}
          filterLabel={t('transactions.filters')}
          createLabel={t('transactions.new')}
          onChange={(query) => patchFilter({ query })}
          onOpenFilters={() => setFiltersOpen(true)}
          onCreate={() => router.push('/transaction/new')}
        />
      </FolderBar>

      {loading ? (
        <View className="flex-1 items-center justify-center">
          <Loader />
        </View>
      ) : sections.length === 0 ? (
        <NoTransactions searching={searching} />
      ) : (
        <ScreenSectionList
          sections={sections}
          stickySectionHeadersEnabled={false}
          ref={list}
          onScroll={onScroll}
          refreshControl={
            <RefreshControl
              refreshing={syncing}
              onRefresh={() => void sync()}
              tintColor={theme.primary}
              colors={[theme.primary]}
              progressBackgroundColor={theme.cardElevated}
            />
          }
          keyExtractor={(item) => item.id}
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
          contentContainerStyle={{ paddingBottom: bottomSpace }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          renderSectionHeader={({ section }) => {
            return (
              <View
                className="flex-row items-center justify-between py-3"
                style={{ backgroundColor: theme.background }}
              >
                <View className="flex-1">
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
            );
          }}
          renderItem={({ item, index }) => (
            <TransactionListRow
              index={index}
              row={item}
              locale={locale}
              baseCurrency={baseCurrency}
              tags={item.tags}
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

      <TransactionFilterSheet
        visible={filtersOpen}
        filter={filter}
        onChange={setFilter}
        onClose={() => setFiltersOpen(false)}
      />

      <Confirm
        visible={confirming !== null}
        destructive={confirming === 'delete'}
        onCancel={() => setConfirming(null)}
        onConfirm={async () => {
          const doing = confirming;
          setConfirming(null);

          if (doing === 'delete')
            await act(deleteTransaction, t('transactions.deleted'));
          if (doing === 'duplicate')
            await act(
              (id) => duplicateTransaction(id, t('transactions.duplicateMark')),
              t('transactions.duplicated'),
            );
          if (doing === 'acceptDrafts')
            await act(
              (id) => setTransactionStatus(id, 'accepted'),
              t('transactions.acceptedChosen'),
              (await draftIdsQuery()).map((row) => row.id),
            );
        }}
      />
    </Screen>
  );
};

export default TransactionsScreen;
