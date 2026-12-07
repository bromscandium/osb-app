import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import type { ScrollViewInstance } from 'react-native';

import { HeaderActions } from '@/components/navigation/HeaderActions';
import { Screen } from '@/components/layout/Screen';
import type { TransactionStatus } from '@/lib/db/schema/transactions';
import { useToast } from '@/components/overlays/Toast';
import { useFormattingStore } from '@/store/formatting';
import { TransactionForm } from '@/features/transactions/components/TransactionForm';
import { partAmount } from '@/features/transactions/domain/split';
import { readPrefill } from '@/features/transactions/domain/prefill';
import {
  formFromPrefill,
  partsFromPrefill,
  splitFromPrefill,
} from '@/features/transactions/domain/prefill-form';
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
import {
  AssistantSheet,
  FormActionRow,
} from '@/features/transactions/components/AssistantSheet';
import type { EntryReply } from '@/features/ai/domain/entry';
import { useTransactionPrefs } from '@/store/transaction-prefs';
import { Confirm } from '@/components/overlays/Confirm';
import { PhotoButton } from '@/features/attachments/components/PhotoButton';
import { fromReceipt } from '@/features/ai/domain/receipt';
import { attachPhoto } from '@/features/attachments/domain/store';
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
  const body = useRef<ScrollViewInstance | null>(null);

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
  const cameFromWidget =
    typeof params.from === 'string' && params.from.length > 0;
  const prefill = readPrefill(params);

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
        <HeaderActions
          items={[
            {
              key: 'save',
              icon: 'Check',
              sf: 'checkmark',
              label: t('common.save'),
              tone: theme.income,
              size: 22,
              onPress: () => void submitRef.current?.(),
            },
          ]}
        />
      }
    >
      <Confirm
        visible={leaving}
        destructive
        onCancel={() => setLeaving(false)}
        onConfirm={() => {
          setLeaving(false);
          quit();
        }}
      />

      <TransactionForm
        past={past ?? []}
        startsFromLast
        initialSplit={splitFromPrefill(prefill)}
        initialParts={partsFromPrefill(prefill)}
        onDirtyChange={setFilled}
        onSaved={leave}
        bindSubmit={(run) => {
          submitRef.current = run;
        }}
        bindFill={(run) => {
          fillRef.current = run;
        }}
        after={
          <FormActionRow
            photo={
              <PhotoButton
                photos={waiting.map((uri) => ({ id: uri, uri }))}
                onAdd={(uri) => setWaiting((held) => [...held, uri])}
                onRemove={(photo) =>
                  setWaiting((held) => held.filter((uri) => uri !== photo.uri))
                }
                onRead={(receipt) => fillRef.current?.(fromReceipt(receipt))}
              />
            }
            assistant={
              prefs.assistantButton ? (
                <AssistantSheet
                  context={context}
                  past={past ?? []}
                  listensFirst={prefs.assistantVoiceFirst}
                  onFilled={(draft) => {
                    fillRef.current?.(draft);

                    if (prefs.assistantAutoSave) void submitRef.current?.();
                  }}
                />
              ) : null
            }
          />
        }
        initial={formFromPrefill(prefill, baseCurrency, defaultOccurredAt)}
        onSubmitSplit={async (values, itemsLine, parts, status) => {
          const groupId = await createSplitTransaction({
            values,
            itemsLine,
            parts: parts.map((part) => ({
              categoryId: part.categoryId,
              accountId: part.accountId,
              amount: partAmount(part),
              note: part.note,
              income: part.income,
            })),
            table: useRatesStore.getState().table,
            baseCurrency,
            status,
          });

          const [first] = await splitGroupQuery(groupId);
          if (first) await keepWaiting(first.id);

          await watchBudgets();
          saved.current = first ? 'list' : 'quit';
        }}
        tagIds={tagIds}
        onTagsChange={setTagIds}
        onSubmit={async (values, itemsLine, status) => {
          const id = await createTransaction({
            values,
            itemsLine,
            table: useRatesStore.getState().table,
            baseCurrency,
            status,
          });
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
