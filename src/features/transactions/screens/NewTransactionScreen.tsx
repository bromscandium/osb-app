import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { BackHandler, Pressable } from 'react-native';

import { Icon } from '@/components/icons/Icon';
import { Screen } from '@/components/layout/Screen';
import { useToast } from '@/components/overlays/Toast';
import { FROM_WIDGET } from '@/config/links';
import { useFormattingStore } from '@/store/formatting';
import { TransactionForm } from '@/features/transactions/components/TransactionForm';
import { partAmount } from '@/features/transactions/domain/split';
import { newId } from '@/lib/id';
import { readPrefill } from '@/features/transactions/domain/prefill';
import { setTransactionTags } from '@/lib/db/repositories/tags';
import { useRatesStore } from '@/store/rates';
import { useLiveData } from '@/hooks/useLiveData';
import {
  transactionSummaryQuery,
  createSplitTransaction,
  createTransaction,
  defaultOccurredAt,
  splitGroupQuery,
} from '@/lib/db/repositories/transactions';
import { useTheme } from '@/lib/theme';
import { useBudgetWatch } from '@/features/budgets/hooks/useBudgetWatch';
import { AssistantComposer } from '@/features/transactions/components/AssistantComposer';
import type { EntryReply } from '@/features/ai/domain/entry';
import { useTransactionPrefs } from '@/store/transaction-prefs';
import { Stack } from '@/components/layout/Stack';
import { AttachmentStrip } from '@/features/attachments/components/AttachmentStrip';
import { attachPhoto, pickPhoto } from '@/features/attachments/domain/store';
import { useLiveQuery } from '@/lib/db/live';
import { accountListQuery } from '@/lib/db/repositories/accounts';
import { categoryListQuery } from '@/lib/db/repositories/categories';

const NewTransactionScreen = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const toast = useToast();
  const baseCurrency = useFormattingStore((state) => state.baseCurrency);
  const watchBudgets = useBudgetWatch();
  const [tagIds, setTagIds] = useState<string[]>([]);
  const [waiting, setWaiting] = useState<string[]>([]);
  const { data: past } = useLiveData(
    () => transactionSummaryQuery(),
    ['transactions'],
  );
  const theme = useTheme();
  const submitRef = useRef<(() => Promise<void>) | null>(null);
  const fillRef = useRef<((draft: EntryReply) => void) | null>(null);
  const prefs = useTransactionPrefs();
  const { i18n } = useTranslation();
  const { data: accounts } = useLiveQuery(accountListQuery());
  const { data: categories } = useLiveQuery(categoryListQuery());

  const context = useMemo(
    () => ({
      today: new Date().toISOString(),
      baseCurrency,
      language: i18n.language,
      categories: (categories ?? [])
        .filter((row) => row.kind === 'expense' || row.kind === 'income')
        .map((row) => ({ id: row.id, name: row.name })),
      accounts: (accounts ?? [])
        .filter((row) => !row.archived)
        .map((row) => ({
          id: row.id,
          name: `${row.name} (${row.currency})`,
          kind: row.typeName ?? undefined,
        })),
    }),
    [accounts, categories, baseCurrency, i18n.language],
  );

  const params = useLocalSearchParams();
  const cameFromWidget = params.from === FROM_WIDGET;
  const prefill = readPrefill(params);

  const keepPhoto = async () => {
    const uri = await pickPhoto();

    if (!uri) {
      toast(t('transactions.noPhotoAccess'), 'info');
      return;
    }

    setWaiting((held) => [...held, uri]);
  };

  const keepWaiting = async (transactionId: string) => {
    for (const uri of waiting) await attachPhoto(transactionId, uri);
  };

  useEffect(() => {
    if (!cameFromWidget) return;

    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        BackHandler.exitApp();

        return true;
      },
    );

    return () => subscription.remove();
  }, [cameFromWidget]);

  const leave = () => {
    toast(t('transactions.created'), 'success');
    if (cameFromWidget) BackHandler.exitApp();
    else router.back();
  };

  return (
    <Screen
      scroll
      back
      title={t('transactions.new')}
      action={
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.save')}
          onPress={() => void submitRef.current?.()}
          className="h-11 w-11 items-center justify-center rounded-lg active:opacity-70"
        >
          <Icon name="Check" size={22} color={theme.primary} />
        </Pressable>
      }
    >
      <TransactionForm
        past={past ?? []}
        startsFromLast
        initialSplit={prefill.parts.length > 1}
        initialParts={
          prefill.parts.length > 1
            ? prefill.parts.map((part) => ({
                key: newId(),
                categoryId: part.categoryId,
                accountId: part.accountId,
                amount: part.amount,
                note: part.note,
                income: part.income,
              }))
            : undefined
        }
        bindSubmit={(run) => {
          submitRef.current = run;
        }}
        bindFill={(run) => {
          fillRef.current = run;
        }}
        onAttach={() => void keepPhoto()}
        attachmentCount={waiting.length}
        attachments={
          waiting.length > 0 ? (
            <AttachmentStrip
              photos={waiting.map((uri) => ({ id: uri, uri }))}
              onRemove={(photo) =>
                setWaiting((held) => held.filter((uri) => uri !== photo.uri))
              }
            />
          ) : null
        }
        below={
          <Stack gap="field">
            {prefs.assistantButton ? (
              <AssistantComposer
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
        }
        initial={{
          type: prefill.type,
          amount: prefill.amount,
          currency: prefill.currency ?? baseCurrency,
          occurredAt: prefill.occurredAt ?? defaultOccurredAt(),
          accountId: prefill.accountId,
          counterAccountId: prefill.counterAccountId,
          categoryId: prefill.categoryId,
          payeeName: prefill.payeeName,
          note: prefill.note,
          rate: prefill.rate,
          baseRate: '',
          received: prefill.received,
        }}
        onSubmitSplit={async (values, payeeName, parts) => {
          const groupId = await createSplitTransaction(
            values,
            payeeName,
            parts.map((part) => ({
              categoryId: part.categoryId,
              accountId: part.accountId,
              amount: partAmount(part),
              note: part.note,
              income: part.income,
            })),
            useRatesStore.getState().table,
            baseCurrency,
          );

          const [first] = await splitGroupQuery(groupId);
          if (first) await keepWaiting(first.id);

          await watchBudgets();
          leave();
        }}
        tagIds={tagIds}
        onTagsChange={setTagIds}
        onSubmit={async (values, payeeName) => {
          const id = await createTransaction(
            values,
            payeeName,
            useRatesStore.getState().table,
            baseCurrency,
          );
          await setTransactionTags(id, tagIds);
          await keepWaiting(id);
          await watchBudgets();
          leave();
        }}
      />
    </Screen>
  );
};

export default NewTransactionScreen;
