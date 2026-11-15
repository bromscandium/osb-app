import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import type { ScrollViewInstance } from 'react-native';

import { Loader } from '@/components/feedback/Loader';
import { Screen } from '@/components/layout/Screen';
import { useToast } from '@/components/overlays/Toast';
import {
  setTransactionTags,
  tagIdsForTransaction,
} from '@/lib/db/repositories/tags';
import { EmptyState } from '@/components/states/EmptyState';
import { TransactionForm } from '@/features/transactions/components/TransactionForm';
import {
  duplicateTransaction,
  replaceSplitTransaction,
  splitGroupQuery,
  splitIntoGroup,
  transactionQuery,
  transactionSummaryQuery,
  updateTransaction,
} from '@/lib/db/repositories/transactions';
import { partAmount } from '@/features/transactions/domain/split';
import {
  editInitial,
  groupTotalOf,
  siblingParts,
} from '@/features/transactions/domain/edit-initial';
import { useRatesStore } from '@/store/rates';
import { useLiveData } from '@/hooks/useLiveData';
import { itemsForQuery } from '@/lib/db/repositories/items';
import {
  heldLines,
  heldRow,
  heldSiblings,
  heldSummary,
  heldTagIds,
} from '@/features/transactions/domain/held-row';
import { useTheme } from '@/lib/theme';
import { useFormattingStore } from '@/store/formatting';
import { useBudgetWatch } from '@/features/budgets/hooks/useBudgetWatch';
import { PhotoButton } from '@/features/attachments/components/PhotoButton';
import { Confirm } from '@/components/overlays/Confirm';
import { IconButton } from '@/components/ui/IconButton';
import { AssistantComposer } from '@/features/transactions/components/AssistantComposer';
import type { ReceiptItem } from '@/features/ai/domain/receipt';
import type { EntryReply } from '@/features/ai/domain/entry';
import { useTransactionPrefs } from '@/store/transaction-prefs';
import { useLiveQuery } from '@/lib/db/live';
import { useSettled } from '@/hooks/useSettled';
import { reasonFor } from '@/lib/errors';
import { accountListQuery } from '@/lib/db/repositories/accounts';
import { categoryListQuery } from '@/lib/db/repositories/categories';
import { useBackPress } from '@/features/navigation/hooks/useBackPress';
import { useAttachments } from '@/features/attachments/hooks/useAttachments';

const useAssistantContext = () => {
  const { i18n } = useTranslation();
  const baseCurrency = useFormattingStore((state) => state.baseCurrency);
  const { data: allAccounts } = useLiveQuery(accountListQuery());
  const { data: allCategories } = useLiveQuery(categoryListQuery());

  return useMemo(
    () => ({
      today: new Date().toISOString(),
      baseCurrency,
      language: i18n.language,
      categories: (allCategories ?? [])
        .filter((row) => row.kind === 'expense' || row.kind === 'income')
        .map((row) => ({ id: row.id, name: row.name })),
      accounts: (allAccounts ?? [])
        .filter((row) => !row.archived)
        .map((row) => ({
          id: row.id,
          name: `${row.name} (${row.currency})`,
          kind: row.typeName ?? undefined,
        })),
    }),
    [allAccounts, allCategories, baseCurrency, i18n.language],
  );
};

const stillLoading = (
  reads: readonly unknown[],
  groupId: string | null,
  siblings: unknown,
): boolean =>
  reads.some((read) => read === undefined) ||
  (groupId !== null && siblings === undefined);

const useEditWaiting = (loading: boolean, held: readonly unknown[]) => {
  const settled = useSettled();
  const { data: accountRows } = useLiveQuery(accountListQuery());
  const { data: categoryRows } = useLiveQuery(categoryListQuery());

  return (
    loading ||
    !settled ||
    [...held, accountRows, categoryRows].some((one) => one == null)
  );
};

const useEditedRows = (id: string) => {
  const { data: rows } = useLiveData(
    () => transactionQuery(id),
    ['transactions'],
    [id],
    { seed: heldRow(id) },
  );
  const { data: lines } = useLiveData(
    () => itemsForQuery([id]),
    ['transaction_items', 'items'],
    [id],
    { seed: heldLines(id) },
  );

  const data = rows?.[0] ?? null;
  const groupId = data?.splitGroupId ?? null;

  const { data: siblings } = useLiveData(
    () => splitGroupQuery(groupId ?? ''),
    ['transactions'],
    [groupId],
    { enabled: groupId !== null, seed: heldSiblings(id) },
  );

  const loading = stillLoading([rows, lines], groupId, siblings);

  return {
    data,
    groupId,
    lines: lines ?? [],
    held: groupId ? (siblings ?? []) : [],
    loading,
  };
};

interface BelowProps {
  assistant: boolean;
  composer: React.ReactNode;
}

const EditBelow = ({ assistant, composer }: BelowProps) =>
  assistant ? composer : undefined;

const EditTransactionScreen = () => {
  const { t } = useTranslation();
  const submitRef = useRef<(() => Promise<void>) | null>(null);
  const router = useRouter();
  const toast = useToast();
  const theme = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const baseCurrency = useFormattingStore((state) => state.baseCurrency);
  const watchBudgets = useBudgetWatch();
  const photos = useAttachments(id);
  const fillRef = useRef<((draft: EntryReply) => void) | null>(null);
  const appendRef = useRef<((items: readonly ReceiptItem[]) => void) | null>(
    null,
  );
  const body = useRef<ScrollViewInstance | null>(null);

  const reachComposer = useCallback(() => {
    setTimeout(() => body.current?.scrollToEnd({ animated: true }), 260);
  }, []);

  const [dirty, setDirty] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const prefs = useTransactionPrefs();

  const tryLeaving = useCallback(() => {
    if (dirty) setLeaving(true);
    else router.back();
  }, [dirty, router]);

  useBackPress(
    () => {
      tryLeaving();

      return true;
    },
    () => dirty,
  );
  const context = useAssistantContext();

  const [tagIds, setTagIds] = useState<string[] | null>(
    () => heldTagIds(id) ?? null,
  );
  const { data: past } = useLiveData(
    () => transactionSummaryQuery(),
    ['transactions'],
    [],
    { seed: heldSummary() },
  );

  const { data, groupId, lines, held, loading } = useEditedRows(id);

  const parts = siblingParts(held);
  const splitting = parts.length > 1;

  const charged = held.find((row) => row.fee !== null) ?? data;

  useEffect(() => {
    void tagIdsForTransaction(id).then(setTagIds);
  }, [id]);

  const waiting = useEditWaiting(loading, [tagIds, past]);

  if (waiting) {
    return (
      <Screen>
        <View className="flex-1 items-center justify-center">
          <Loader />
        </View>
      </Screen>
    );
  }

  if (!data) {
    return (
      <Screen back title={t('transactions.edit')}>
        <EmptyState icon="Receipt" title={t('transactions.notFound')} />
      </Screen>
    );
  }

  return (
    <Screen
      scroll
      back
      onBack={tryLeaving}
      bodyRef={body}
      title={t('transactions.edit')}
      action={
        <View className="flex-row items-center gap-2">
          <IconButton
            icon="Copy"
            label={t('transactions.duplicate')}
            tone={theme.mutedForeground}
            onPress={() => {
              void duplicateTransaction(
                data.id,
                t('transactions.duplicateMark'),
              )
                .then((copy) => {
                  toast(t('transactions.duplicated'), 'success');
                  router.replace(`/transaction/${copy}`);
                })
                .catch((failure: unknown) =>
                  toast(reasonFor(failure) ?? String(failure), 'error'),
                );
            }}
          />

          <IconButton
            icon="Check"
            label={t('common.save')}
            tone={theme.income}
            size={22}
            onPress={() => void submitRef.current?.()}
          />
        </View>
      }
    >
      <Confirm
        visible={leaving}
        destructive
        onCancel={() => setLeaving(false)}
        onConfirm={() => {
          setLeaving(false);
          router.back();
        }}
      />

      <TransactionForm
        past={past ?? []}
        onDirtyChange={setDirty}
        onSaved={() => {
          toast(t('transactions.updated'), 'success');
          router.dismissTo('/');
        }}
        bindSubmit={(run) => {
          submitRef.current = run;
        }}
        initialSplit={splitting}
        initialParts={splitting ? parts : undefined}
        initial={editInitial(
          data,
          lines,
          { split: splitting, groupTotal: groupTotalOf(held) },
          charged,
        )}
        tagIds={tagIds ?? []}
        onTagsChange={setTagIds}
        bindFill={(run) => {
          fillRef.current = run;
        }}
        bindAppend={(run) => {
          appendRef.current = run;
        }}
        below={
          <EditBelow
            assistant={prefs.assistantButton}
            composer={
              <AssistantComposer
                onFocus={reachComposer}
                context={context}
                past={past ?? []}
                listensFirst={prefs.assistantVoiceFirst}
                onFilled={(draft) => {
                  fillRef.current?.(draft);

                  if (prefs.assistantAutoSave) void submitRef.current?.();
                }}
              />
            }
          />
        }
        after={
          <PhotoButton
            photos={photos.photos}
            onAdd={photos.add}
            onRemove={photos.remove}
            onRead={(receipt) => appendRef.current?.(receipt.items)}
          />
        }
        onSubmitSplit={async (values, itemsLine, chosen, status) => {
          const rows = chosen.map((part) => ({
            categoryId: part.categoryId,
            accountId: part.accountId,
            amount: partAmount(part),
            note: part.note,
            income: part.income,
          }));

          if (groupId)
            await replaceSplitTransaction(groupId, {
              values,
              itemsLine,
              parts: rows,
              table: useRatesStore.getState().table,
              baseCurrency,
              status,
            });
          else
            await splitIntoGroup(data.id, {
              values,
              itemsLine,
              parts: rows,
              table: useRatesStore.getState().table,
              baseCurrency,
              status,
            });

          await watchBudgets();
        }}
        onSubmit={async (values, itemsLine, status) => {
          await updateTransaction(data.id, {
            values,
            itemsLine,
            table: useRatesStore.getState().table,
            baseCurrency,
            status,
          });
          await watchBudgets();
          await setTransactionTags(data.id, tagIds ?? []);
        }}
      />
    </Screen>
  );
};

export default EditTransactionScreen;
