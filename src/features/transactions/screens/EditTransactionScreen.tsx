import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import type { ScrollView } from 'react-native';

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
import {
  emptyPart,
  partAmount,
  type SplitPart,
} from '@/features/transactions/domain/split';
import { fromMicros, microsFromRaw } from '@/lib/money';
import { useRatesStore } from '@/store/rates';
import { useLiveData } from '@/hooks/useLiveData';
import { itemsForQuery } from '@/lib/db/repositories/items';
import { heldRow } from '@/features/transactions/domain/held-row';
import { useTheme } from '@/lib/theme';
import { useFormattingStore } from '@/store/formatting';
import { useBudgetWatch } from '@/features/budgets/hooks/useBudgetWatch';
import { AttachmentStrip } from '@/features/attachments/components/AttachmentStrip';
import { Stack } from '@/components/layout/Stack';
import { Overlay } from '@/components/overlays/Overlay';
import { OverlayTitle } from '@/components/overlays/OverlayTitle';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { Text } from '@/components/ui/Text';
import { AssistantComposer } from '@/features/transactions/components/AssistantComposer';
import { ReceiptButton } from '@/features/ai/components/ReceiptButton';
import type { ReceiptItem } from '@/features/ai/domain/receipt';
import { attachPhoto } from '@/features/attachments/domain/store';
import type { EntryReply } from '@/features/ai/domain/entry';
import { useTransactionPrefs } from '@/store/transaction-prefs';
import { useLiveQuery } from '@/lib/db/live';
import { accountListQuery } from '@/lib/db/repositories/accounts';
import { categoryListQuery } from '@/lib/db/repositories/categories';
import { useBackPress } from '@/features/navigation/hooks/useBackPress';
import { useAttachments } from '@/features/attachments/hooks/useAttachments';
import {
  appliedRate,
  rateText,
} from '@/features/transactions/domain/rate-fields';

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
  const body = useRef<ScrollView | null>(null);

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
  const { i18n } = useTranslation();
  const { data: allAccounts } = useLiveQuery(accountListQuery());
  const { data: allCategories } = useLiveQuery(categoryListQuery());

  const context = useMemo(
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

  const [tagIds, setTagIds] = useState<string[]>([]);
  const { data: past } = useLiveData(
    () => transactionSummaryQuery(),
    ['transactions'],
  );

  const { data: rows } = useLiveData(
    () => transactionQuery(id),
    ['transactions'],
    [id],
    true,
    heldRow(id),
  );
  const { data: lines } = useLiveData(
    () => itemsForQuery([id]),
    ['transaction_items', 'items'],
    [id],
  );

  const data = rows?.[0] ?? null;
  const groupId = data?.splitGroupId ?? null;

  const { data: siblings } = useLiveData(
    () => splitGroupQuery(groupId ?? ''),
    ['transactions'],
    [groupId],
    groupId !== null,
  );

  const held = groupId ? (siblings ?? []) : [];

  const parts: SplitPart[] = held.map((row) => ({
    ...emptyPart(row.id, Number(row.amount) > 0),
    amount: Math.abs(fromMicros(microsFromRaw(row.amount))).toFixed(2),
    categoryId: row.categoryId,
    accountId: row.accountId,
    note: row.note ?? '',
  }));

  const charged = held.find((row) => row.fee !== null) ?? data;

  const groupTotal = held.reduce((sum, row) => sum + Number(row.amount), 0);

  useEffect(() => {
    void tagIdsForTransaction(id).then(setTagIds);
  }, [id]);

  if (
    rows === undefined ||
    lines === undefined ||
    (groupId !== null && siblings === undefined)
  ) {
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
              ).then((copy) => {
                toast(t('transactions.duplicated'), 'success');
                router.replace(`/transaction/${copy}`);
              });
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
      <Overlay visible={leaving} onClose={() => setLeaving(false)}>
        <Stack gap="inline">
          <OverlayTitle>{t('transactions.leaveTitle')}</OverlayTitle>

          <Text variant="caption">{t('transactions.leaveHint')}</Text>

          <View className="gap-2 pt-2">
            <Button
              label={t('common.save')}
              onPress={() => {
                setLeaving(false);
                void submitRef.current?.();
              }}
            />
            <Button
              variant="outline"
              label={t('common.cancel')}
              onPress={() => {
                setLeaving(false);
                router.back();
              }}
            />
          </View>
        </Stack>
      </Overlay>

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
        onAttach={photos.add}
        attachmentCount={photos.photos.length}
        initialSplit={parts.length > 1}
        initialParts={parts.length > 1 ? parts : undefined}
        initial={{
          status: data.status,
          type: data.type,
          amount: Math.abs(
            fromMicros(
              microsFromRaw(parts.length > 1 ? groupTotal : data.amount),
            ),
          ).toFixed(2),
          currency: data.currency,
          occurredAt: data.occurredAt,
          accountId: data.accountId,
          counterAccountId: data.counterAccountId,
          categoryId: data.categoryId,
          itemsLine: data.itemsLine ?? '',
          itemPrices: (lines ?? []).map((line) =>
            line.amount === null
              ? ''
              : String(fromMicros(microsFromRaw(line.amount))),
          ),
          note: data.note ?? '',
          counted: data.counted,
          negative: data.amount < 0,
          rate:
            data.accountAmount === null || data.accountAmount === data.amount
              ? ''
              : rateText(appliedRate(data.amount, data.accountAmount)),
          baseRate: data.fxRate === 1 ? '' : rateText(data.fxRate),
          received:
            data.counterAmount === null
              ? ''
              : String(fromMicros(microsFromRaw(data.counterAmount))),
          fee:
            charged?.fee == null
              ? ''
              : String(fromMicros(microsFromRaw(charged.fee))),
          feeCurrency: charged?.feeCurrency ?? '',
        }}
        tagIds={tagIds}
        onTagsChange={setTagIds}
        bindFill={(run) => {
          fillRef.current = run;
        }}
        bindAppend={(run) => {
          appendRef.current = run;
        }}
        below={
          photos.photos.length > 0 || prefs.assistantButton ? (
            <Stack gap="field">
              {photos.photos.length > 0 ? (
                <AttachmentStrip
                  photos={photos.photos}
                  onRemove={photos.remove}
                />
              ) : null}

              {prefs.assistantButton ? (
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
              ) : null}
            </Stack>
          ) : undefined
        }
        after={
          prefs.receiptButton ? (
            <ReceiptButton
              onRead={(receipt, uri) => {
                appendRef.current?.(receipt.items);

                if (prefs.receiptAttach) void attachPhoto(id, uri);
              }}
            />
          ) : undefined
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
            await replaceSplitTransaction(
              groupId,
              values,
              itemsLine,
              rows,
              useRatesStore.getState().table,
              baseCurrency,
              status,
            );
          else
            await splitIntoGroup(
              data.id,
              values,
              itemsLine,
              rows,
              useRatesStore.getState().table,
              baseCurrency,
            );

          await watchBudgets();
        }}
        onSubmit={async (values, itemsLine, status) => {
          await updateTransaction(
            data.id,
            values,
            itemsLine,
            useRatesStore.getState().table,
            baseCurrency,
            status,
          );
          await watchBudgets();
          await setTransactionTags(data.id, tagIds);
        }}
      />
    </Screen>
  );
};

export default EditTransactionScreen;
