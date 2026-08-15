import { useLiveQuery } from '@/lib/db/live';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, Keyboard, Pressable, ScrollView, View } from 'react-native';

import { Icon } from '@/components/icons/Icon';
import { useToast } from '@/components/overlays/Toast';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Text } from '@/components/ui/Text';
import { LAYOUT } from '@/config/spacing';
import { readReady } from '@/features/ai/domain/choice';
import {
  chatModes,
  draftSummary,
  MODE_ICONS,
  MODE_LABELS,
  sendsDigest,
  type ChatMode,
} from '@/features/ai/domain/chat';
import { readEntryReply } from '@/features/ai/domain/entry';
import { systemFor, userFor } from '@/features/ai/domain/prompt';
import { TOOLS } from '@/features/ai/domain/tools';
import { FAILURE_LABELS } from '@/features/banks/domain/sync';
import { accountListQuery } from '@/lib/db/repositories/accounts';
import { accountBalance } from '@/features/accounts/domain/balance';
import { categoryListQuery } from '@/lib/db/repositories/categories';
import {
  transactionSummaryQuery,
  createTransaction,
} from '@/lib/db/repositories/transactions';
import { newId } from '@/lib/id';
import { cn } from '@/lib/cn';
import { useTheme } from '@/lib/theme';
import { useChatStore } from '@/store/chat';
import { useFormattingStore } from '@/store/formatting';
import { useKeyboardLift } from '@/hooks/useKeyboardLift';
import { converse } from '../domain/conversation';
import { runTool } from '../domain/tool-answers';
import { Loader } from '@/components/feedback/Loader';
import { budgetListQuery } from '@/lib/db/repositories/budgets';
import { recurrenceListQuery } from '@/lib/db/repositories/recurrences';
import { readBudgets } from '@/features/budgets/domain/state';
import { categoryLabel } from '@/features/categories/domain/system';
import { rateBetween } from '@/features/rates/domain/api';
import { useRatesStore } from '@/store/rates';
import { TransactionCard } from '@/features/transactions/components/TransactionCard';
import {
  CitedTransactions,
  type CitedFace,
} from '@/features/ai/components/CitedTransactions';
import { microsFromRaw } from '@/lib/money';
import { signedAmount } from '@/features/transactions/domain/draft';
import type { EntryReply } from '@/features/ai/domain/entry';
import { tagLinkQuery } from '@/lib/db/repositories/tag-links';

const MAX_TOKENS = 600;

export const ChatPanel = () => {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const toast = useToast();
  const baseCurrency = useFormattingStore((state) => state.baseCurrency);
  const theme = useTheme();

  const { data: accounts } = useLiveQuery(accountListQuery());
  const { data: categories } = useLiveQuery(categoryListQuery());
  const { data: rows } = useLiveQuery(transactionSummaryQuery());
  const { data: budgets } = useLiveQuery(budgetListQuery());
  const { data: recurring } = useLiveQuery(recurrenceListQuery());
  const { data: tagLinks } = useLiveQuery(tagLinkQuery());
  const table = useRatesStore((store) => store.table);

  const [mode, setMode] = useState<ChatMode>('read');
  const [pickingMode, setPickingMode] = useState(false);
  const [said, setSaid] = useState('');
  const [busy, setBusy] = useState(false);
  const messages = useChatStore((state) => state.messages);
  const setMessages = useChatStore((state) => state.setMessages);
  const [step, setStep] = useState<'thinking' | 'looking' | null>(null);
  const scroller = useRef<ScrollView>(null);
  const { height: keyboardHeight, room } = useKeyboardLift(0);

  useEffect(() => {
    Keyboard.dismiss();
  }, []);

  const facesFor = (ids: readonly string[]): CitedFace[] =>
    ids.flatMap((id) => {
      const row = (rows ?? []).find((entry) => entry.id === id);
      if (!row) return [];

      return [
        {
          id: row.id,
          type: row.type,
          title: row.payeeName ?? row.categoryName ?? row.note ?? '—',
          categoryName: row.categoryName,
          categoryIcon: row.categoryIcon,
          categoryColor: row.categoryColor,
          accountName: row.accountName,
          amount: microsFromRaw(row.amount),
          currency: row.currency,
          when: row.occurredAt.slice(0, 10),
        },
      ];
    });

  const keep = async (draft: EntryReply | null | undefined) => {
    if (!draft?.accountId) {
      toast(t('transactions.errors.account'), 'error');
      return;
    }

    try {
      await createTransaction(
        {
          type: draft.type,
          amount: signedAmount(draft.type, draft.amount),
          currency: draft.currency,
          occurredAt: draft.occurredAt,
          accountId: draft.accountId,
          counterAccountId: null,
          categoryId: draft.categoryId,
          note: draft.note,
          rate: null,
          baseRate: null,
          received: null,
        },
        draft.payee,
        table,
        baseCurrency,
      );

      toast(t('ai.saved'), 'success');
    } catch (failure) {
      toast(
        failure instanceof Error ? failure.message : t('ai.noAnswer'),
        'error',
      );
    }
  };

  const send = async () => {
    const question = said.trim();
    if (question.length === 0) return;

    setSaid('');
    void setMessages([
      ...useChatStore.getState().messages,
      { id: newId(), from: 'you', text: question },
    ]);
    setBusy(true);

    const state = await readReady();

    if (state.kind !== 'ready') {
      setBusy(false);
      toast(
        t(state.kind === 'noVendor' ? 'ai.noVendor' : 'ai.needsKey'),
        'error',
      );
      return;
    }

    const now = new Date();

    const context = {
      today: now.toISOString(),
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
    };

    const asking = {
      mode,
      context,
      question,
      history: messages.map((message) => ({
        from:
          message.from === 'you' ? ('you' as const) : ('assistant' as const),
        text: message.text,
      })),
    };

    let failure: string | null = null;
    const cited: string[] = [];

    setStep('thinking');

    const spoken = await converse(userFor(asking), {
      onStep: setStep,
      ask: async (user) => {
        const result = await state.choice.vendor.ask(
          state.key,
          state.choice.model,
          {
            system: systemFor(asking),
            user,
            maxTokens: MAX_TOKENS,
            ...(sendsDigest(asking.mode) ? { tools: TOOLS } : {}),
          },
        );

        if (result.ok) return result.value;

        failure = [t(FAILURE_LABELS[result.error.kind]), result.error.detail]
          .filter(Boolean)
          .join(' · ');

        return null;
      },
      run: (reply) => {
        if (reply.kind !== 'call') return t('ai.unknownTool');

        const answer = runTool(
          reply.call,
          {
            rows: (rows ?? []) as never,
            accounts: (accounts ?? [])
              .filter((account) => !account.archived)
              .map((account) => ({
                name: account.name,
                currency: account.currency,
                balance: Number(
                  accountBalance({
                    openingBalance: account.openingBalance,
                    movement: account.movement,
                    counterMovement: account.counterMovement,
                  }),
                ),
              })),
            budgets: readBudgets(
              budgets ?? [],
              rows ?? [],
              (budget) =>
                categoryLabel(budget.categoryId, budget.categoryName ?? '', t),
              baseCurrency,
              (currency) => rateBetween(currency, baseCurrency, table),
              now,
            ).map((reading) => ({
              name: reading.name,
              limit: reading.limit,
              spent: Number(reading.spent),
            })),
            due: (recurring ?? [])
              .filter((entry) => entry.nextRunAt)
              .map((entry) => ({
                name:
                  (entry.template as { note?: string }).note ?? entry.frequency,
                when: entry.nextRunAt ?? '',
                amount: Number(
                  (entry.template as { amount?: number }).amount ?? 0,
                ),
                currency:
                  (entry.template as { currency?: string }).currency ??
                  baseCurrency,
              })),
            rates: table?.rates ?? {},
            tags: (tagLinks ?? []).reduce<Record<string, string[]>>(
              (held, link) => {
                held[link.transactionId] = [
                  ...(held[link.transactionId] ?? []),
                  link.name,
                ];

                return held;
              },
              {},
            ),
          },
          {
            baseCurrency,
            uncategorised: t('categories.other'),
            today: now.toISOString().slice(0, 10),
          },
        );

        cited.push(...answer.cited);

        return answer.text;
      },
    });

    setBusy(false);
    setStep(null);

    if (spoken === null) {
      void setMessages([
        ...useChatStore.getState().messages,
        {
          id: newId(),
          from: 'trouble',
          text: failure ?? t('ai.noAnswer'),
        },
      ]);

      return;
    }

    const answer = { ok: true as const, value: spoken };

    const draft =
      mode === 'read' ? null : readEntryReply(answer.value, context);

    void setMessages([
      ...useChatStore.getState().messages,
      {
        id: newId(),
        from: 'assistant',
        text: draft ? draftSummary(draft) : answer.value.trim(),
        draft,
        cited: [...new Set(cited)],
      },
    ]);
  };

  return (
    <View className="flex-1">
      <View className={cn('flex-row pb-2', LAYOUT.screenX)}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t(MODE_LABELS[mode])}
          onPress={() => setPickingMode((was) => !was)}
          className="flex-row items-center gap-2 rounded-full border border-border bg-card px-3 py-2 active:opacity-70"
        >
          <Icon name={MODE_ICONS[mode]} size={16} color={theme.primary} />
          <Text variant="label">{t(MODE_LABELS[mode])}</Text>
          <Icon name="ChevronDown" size={16} color={theme.mutedForeground} />
        </Pressable>
      </View>

      {pickingMode ? (
        <View className={cn('pb-2', LAYOUT.screenX)}>
          <View className="self-start rounded-lg border border-border bg-card">
            {chatModes.map((value) => (
              <Pressable
                key={value}
                accessibilityRole="button"
                accessibilityState={{ selected: value === mode }}
                onPress={() => {
                  setMode(value);
                  setPickingMode(false);
                }}
                className="flex-row items-center gap-2 px-4 py-3 active:opacity-70"
              >
                <Icon
                  name={MODE_ICONS[value]}
                  size={16}
                  color={value === mode ? theme.primary : theme.mutedForeground}
                />
                <Text
                  variant="label"
                  tone={value === mode ? 'primary' : undefined}
                >
                  {t(MODE_LABELS[value])}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}

      <ScrollView
        ref={scroller}
        className="flex-1 bg-primary/[0.04]"
        contentContainerClassName={LAYOUT.screen}
        contentContainerStyle={{ flexGrow: 1, justifyContent: 'flex-end' }}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() =>
          scroller.current?.scrollToEnd({ animated: true })
        }
        onLayout={() => scroller.current?.scrollToEnd({ animated: true })}
      >
        {messages.map((message) => (
          <View
            key={message.id}
            className={cn(
              'mb-2 max-w-[85%]',
              message.from === 'you' ? 'self-end' : 'self-start',
            )}
          >
            <Card>
              <Text
                selectable
                tone={message.from === 'trouble' ? 'destructive' : undefined}
              >
                {message.text}
              </Text>

              {message.from === 'assistant' && message.cited ? (
                <CitedTransactions
                  faces={facesFor(message.cited)}
                  locale={i18n.language}
                  onOpen={(id) => router.push(`/transaction/${id}`)}
                />
              ) : null}

              {message.from === 'assistant' && message.draft ? (
                <View className="gap-3 pt-3">
                  <TransactionCard
                    locale={i18n.language}
                    face={{
                      type: message.draft.type,
                      title:
                        message.draft.payee ??
                        message.draft.note ??
                        (categories ?? []).find(
                          (row) => row.id === message.draft?.categoryId,
                        )?.name ??
                        t('transactions.view'),
                      categoryName:
                        (categories ?? []).find(
                          (row) => row.id === message.draft?.categoryId,
                        )?.name ?? null,
                      categoryIcon:
                        (categories ?? []).find(
                          (row) => row.id === message.draft?.categoryId,
                        )?.icon ?? null,
                      categoryColor:
                        (categories ?? []).find(
                          (row) => row.id === message.draft?.categoryId,
                        )?.color ?? null,
                      accountName:
                        (accounts ?? []).find(
                          (row) => row.id === message.draft?.accountId,
                        )?.name ?? null,
                      amount: signedAmount(
                        message.draft.type,
                        message.draft.amount,
                      ),
                      currency: message.draft.currency,
                      note: message.draft.note,
                    }}
                  />

                  <View className="flex-row gap-2">
                    <View className="flex-1">
                      <Button
                        label={t('ai.confirm')}
                        onPress={() => void keep(message.draft)}
                      />
                    </View>

                    <Button
                      variant="outline"
                      label={t('common.edit')}
                      onPress={() =>
                        router.push({
                          pathname: '/transaction/new',
                          params: {
                            type: message.draft?.type ?? 'expense',
                            amount: String(message.draft?.amount ?? ''),
                            currency: message.draft?.currency ?? baseCurrency,
                            payee: message.draft?.payee ?? '',
                            note: message.draft?.note ?? '',
                            occurredAt: message.draft?.occurredAt ?? '',
                          },
                        })
                      }
                    />
                  </View>
                </View>
              ) : null}
            </Card>
          </View>
        ))}

        {step ? (
          <View className="mb-2 max-w-[85%] self-start">
            <Card>
              <View className="flex-row items-center gap-3">
                <Loader size={22} />
                <Text variant="caption">
                  {t(step === 'looking' ? 'ai.looking' : 'ai.thinking')}
                </Text>
              </View>
            </Card>
          </View>
        ) : null}

        {messages.length === 0 ? (
          <View className="flex-1 items-center justify-center py-16">
            <Icon name="Bot" size={40} color={theme.mutedForeground} />
            <Text variant="label" className="pt-3 text-center">
              {t('ai.greeting')}
            </Text>
          </View>
        ) : null}
      </ScrollView>

      <Animated.View
        style={{ paddingBottom: room }}
        className={cn(
          'border-t border-border bg-background pb-4 pt-3',
          LAYOUT.screenX,
        )}
      >
        <View className="flex-row items-end gap-2">
          <View className="flex-1">
            <Input
              value={said}
              autoFocus={false}
              multiline
              onChangeText={setSaid}
            />
          </View>

          <Button
            label={busy ? t('ai.thinking') : t('ai.send')}
            disabled={busy || said.trim().length === 0}
            onPress={() => void send()}
          />
        </View>
      </Animated.View>

      <Animated.View style={{ height: keyboardHeight }} />
    </View>
  );
};
