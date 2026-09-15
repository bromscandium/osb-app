import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { View } from 'react-native';
import type { ScrollView } from 'react-native';

import { IconButton } from '@/components/ui/IconButton';
import { Screen } from '@/components/layout/Screen';
import type { TransactionStatus } from '@/lib/db/schema/transactions';
import { useToast } from '@/components/overlays/Toast';
import { FROM_WIDGET } from '@/config/links';
import { useFormattingStore } from '@/store/formatting';
import { TransactionForm } from '@/features/transactions/components/TransactionForm';
import { partAmount } from '@/features/transactions/domain/split';
import { newId } from '@/lib/id';
import { readPrefill } from '@/features/transactions/domain/prefill';
import { defaultNegative } from '@/features/transactions/domain/draft';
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
import { Overlay } from '@/components/overlays/Overlay';
import { OverlayTitle } from '@/components/overlays/OverlayTitle';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { AttachmentStrip } from '@/features/attachments/components/AttachmentStrip';
import { ReceiptButton } from '@/features/ai/components/ReceiptButton';
import { fromReceipt } from '@/features/ai/domain/receipt';
import { attachPhoto, pickPhoto } from '@/features/attachments/domain/store';
import { useBackPress } from '@/features/navigation/hooks/useBackPress';
import { leaveApp } from '@/features/navigation/hooks/useSystemBack';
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
  const submitRef = useRef<
    ((status?: TransactionStatus) => Promise<void>) | null
  >(null);
  const [filled, setFilled] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const body = useRef<ScrollView | null>(null);

  const reachComposer = useCallback(() => {
    setTimeout(() => body.current?.scrollToEnd({ animated: true }), 260);
  }, []);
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

  const quit = useCallback(() => {
    if (cameFromWidget) leaveApp();
    else router.back();
  }, [cameFromWidget, router]);

  const tryLeaving = useCallback(() => {
    if (!filled) {
      quit();
      return;
    }

    setLeaving(true);
  }, [filled, quit]);

  useBackPress(
    () => {
      tryLeaving();

      return true;
    },
    () => filled,
  );

  const saved = useRef<'list' | 'quit' | null>(null);

  const leave = () => {
    const how = saved.current;
    saved.current = null;
    if (how === null) return;

    toast(t('transactions.created'), 'success');

    if (how === 'quit' || cameFromWidget) {
      quit();
      return;
    }

    router.dismissTo('/');
  };

  return (
    <Screen
      scroll
      back
      onBack={tryLeaving}
      bodyRef={body}
      title={t('transactions.new')}
      action={
        <IconButton
          icon="Check"
          label={t('common.save')}
          tone={theme.income}
          size={22}
          onPress={() => void submitRef.current?.()}
        />
      }
    >
      <Overlay visible={leaving} onClose={() => setLeaving(false)}>
        <Stack gap="inline">
          <OverlayTitle>{t('transactions.leaveTitle')}</OverlayTitle>

          <Text variant="caption">{t('transactions.leaveHint')}</Text>

          <View className="gap-2 pt-2">
            <Button
              label={t('transactions.leaveDraft')}
              onPress={() => {
                setLeaving(false);
                void submitRef.current?.('draft');
              }}
            />
            <Button
              variant="outline"
              label={t('common.cancel')}
              onPress={() => {
                setLeaving(false);
                quit();
              }}
            />
          </View>
        </Stack>
      </Overlay>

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
        onDirtyChange={setFilled}
        onSaved={leave}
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
              <View className="gap-2">
                <Text variant="label" tone="muted">
                  {t('settings.ai')}
                </Text>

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
              </View>
            ) : null}

            {prefs.receiptButton ? (
              <View className="gap-2">
                <Text variant="label" tone="muted">
                  {t('transactions.receiptTitle')}
                </Text>

                <ReceiptButton
                  onRead={(receipt, uri) => {
                    fillRef.current?.(fromReceipt(receipt));

                    if (prefs.receiptAttach)
                      setWaiting((held) => [...held, uri]);
                  }}
                />
              </View>
            ) : null}
          </Stack>
        }
        initial={{
          status: 'accepted',
          type: prefill.type,
          amount: prefill.amount,
          currency: prefill.currency ?? baseCurrency,
          occurredAt: prefill.occurredAt ?? defaultOccurredAt(),
          accountId: prefill.accountId,
          counterAccountId: prefill.counterAccountId,
          categoryId: prefill.categoryId,
          itemsLine: prefill.itemsLine,
          itemPrices: [],
          note: prefill.note,
          counted: true,
          negative: defaultNegative(prefill.type ?? 'expense'),
          rate: prefill.rate,
          baseRate: '',
          received: prefill.received,
        }}
        onSubmitSplit={async (values, itemsLine, parts, status) => {
          const groupId = await createSplitTransaction(
            values,
            itemsLine,
            parts.map((part) => ({
              categoryId: part.categoryId,
              accountId: part.accountId,
              amount: partAmount(part),
              note: part.note,
              income: part.income,
            })),
            useRatesStore.getState().table,
            baseCurrency,
            status,
          );

          const [first] = await splitGroupQuery(groupId);
          if (first) await keepWaiting(first.id);

          await watchBudgets();
          saved.current = first ? 'list' : 'quit';
        }}
        tagIds={tagIds}
        onTagsChange={setTagIds}
        onSubmit={async (values, itemsLine, status) => {
          const id = await createTransaction(
            values,
            itemsLine,
            useRatesStore.getState().table,
            baseCurrency,
            status,
          );
          await setTransactionTags(id, tagIds);
          await keepWaiting(id);
          await watchBudgets();
          saved.current = 'list';
        }}
      />
    </Screen>
  );
};

export default NewTransactionScreen;
