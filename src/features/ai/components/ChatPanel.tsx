import { useQuery } from '@tanstack/react-query';
import { useLiveData } from '@/hooks/useLiveData';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, Keyboard, Pressable, ScrollView, View } from 'react-native';

import { Icon } from '@/components/icons/Icon';
import { FadeIn } from '@/components/motion/FadeIn';
import { useToast } from '@/components/overlays/Toast';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Text } from '@/components/ui/Text';
import { LAYOUT } from '@/config/spacing';
import { READY, readReady } from '@/features/ai/domain/choice';
import {
  chatModes,
  draftSummary,
  MODE_ICONS,
  MODE_LABELS,
  sendsDigest,
  type ChatMode,
} from '@/features/ai/domain/chat';
import { missingIn, readEntryReply } from '@/features/ai/domain/entry';
import { clockOf } from '@/features/ai/domain/clock';
import { fillGaps } from '@/features/ai/domain/fill-gaps';
import { writeWanted } from '@/features/ai/domain/permission';
import { systemFor, userFor } from '@/features/ai/domain/prompt';
import { TOOLS } from '@/features/ai/domain/tools';
import { FAILURE_LABELS } from '@/features/banks/domain/sync';
import { accountListQuery } from '@/lib/db/repositories/accounts';
import { accountBalance } from '@/features/accounts/domain/balance';
import { categoryListQuery } from '@/lib/db/repositories/categories';
import {
  LEDGER_DEPTH,
  transactionSummaryQuery,
  createSplitTransaction,
  createTransaction,
  splitGroupQuery,
} from '@/lib/db/repositories/transactions';
import { newId } from '@/lib/id';
import { nowIso } from '@/lib/time';
import { cn } from '@/lib/cn';
import { useTheme } from '@/lib/theme';
import { useChatStore } from '@/store/chat';
import { useTransactionPrefs } from '@/store/transaction-prefs';
import { useFormattingStore } from '@/store/formatting';
import { useKeyboardLift } from '@/hooks/useKeyboardLift';
import { converse } from '../domain/conversation';
import { runTool } from '../domain/tool-answers';
import { Loader } from '@/components/feedback/Loader';
import { useBottomSpace } from '@/components/navigation/BottomSpace';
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
import { microsFromRaw, toMicros } from '@/lib/money';
import { signedAmount } from '@/features/transactions/domain/draft';
import type { EntryReply } from '@/features/ai/domain/entry';
import { tagLinkQuery } from '@/lib/db/repositories/tag-links';
import { useDictation } from '@/features/ai/hooks/useDictation';
import { MicButton } from '@/features/ai/components/MicButton';
import { DraftParts } from '@/features/ai/components/DraftParts';

const MAX_TOKENS = 600;

const TROUBLE_LABELS = {
  refused: 'ai.micRefused',
  failed: 'ai.micFailed',
  nothing: 'ai.micNothing',
  noVendor: 'ai.needsKey',
} as const;

const SOFT_TROUBLE = ['nothing'];

const looksLikeJson = (text: string): boolean =>
  text.trim().startsWith('{') || text.trim().startsWith('```');

export const ChatPanel = () => {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const toast = useToast();
  const baseCurrency = useFormattingStore((state) => state.baseCurrency);
  const theme = useTheme();

  const { data: accounts } = useLiveData(
    () => accountListQuery(),
    ['accounts', 'account_types', 'transactions'],
  );
  const { data: categories } = useLiveData(
    () => categoryListQuery(),
    ['categories'],
  );
  const { data: rows } = useLiveData(
    () => transactionSummaryQuery(LEDGER_DEPTH),
    ['transactions', 'accounts', 'categories', 'payees'],
  );
  const { data: budgets } = useLiveData(
    () => budgetListQuery(),
    ['budgets', 'categories', 'accounts'],
  );
  const { data: recurring } = useLiveData(
    () => recurrenceListQuery(),
    ['recurrences'],
  );
  const { data: tagLinks } = useLiveData(
    () => tagLinkQuery(),
    ['transaction_tags', 'tags'],
  );
  const table = useRatesStore((store) => store.table);

  const [mode, setMode] = useState<ChatMode>('read');
  const [said, setSaid] = useState('');
  const [busy, setBusy] = useState(false);
  const [pickingMode, setPickingMode] = useState(false);
  const messages = useChatStore((state) => state.messages);
  const setMessages = useChatStore((state) => state.setMessages);
  const [step, setStep] = useState<'thinking' | 'looking' | null>(null);
  const scroller = useRef<ScrollView>(null);
  const { height: keyboardHeight, room } = useKeyboardLift(12);
  const space = useBottomSpace();
  const [menuFade] = useState(() => new Animated.Value(0));
  const prefs = useTransactionPrefs();

  const dictation = useDictation({
    onHeard: setSaid,
    onTrouble: (trouble) =>
      toast(
        t(TROUBLE_LABELS[trouble]),
        SOFT_TROUBLE.includes(trouble) ? 'info' : 'error',
      ),
  });

  const { data: readiness } = useQuery({ queryKey: READY, queryFn: readReady });
  const ready = readiness?.kind === 'ready';

  useEffect(() => {
    const fading = Animated.timing(menuFade, {
      toValue: pickingMode ? 1 : 0,
      duration: 160,
      useNativeDriver: true,
    });

    fading.start();

    return () => fading.stop();
  }, [pickingMode, menuFade]);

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

  const forget = (messageId: string) =>
    void setMessages(
      useChatStore
        .getState()
        .messages.filter((message) => message.id !== messageId),
    );

  const markSaved = (messageId: string | undefined, savedId: string) => {
    if (!messageId) return;

    void setMessages(
      useChatStore
        .getState()
        .messages.map((message) =>
          message.id === messageId && message.from === 'assistant'
            ? { ...message, saved: true, savedId }
            : message,
        ),
    );
  };

  const keep = async (
    draft: EntryReply | null | undefined,
    messageId?: string,
  ) => {
    if (!draft) return;

    if (missingIn(draft).includes('transactions.account')) {
      toast(t('transactions.errors.account'), 'error');
      return;
    }

    if (draft.type === 'transfer' && !draft.counterAccountId) {
      toast(t('transactions.errors.transferNeedsCounterAccount'), 'error');
      return;
    }

    try {
      if ((draft.parts ?? []).length > 1) {
        const groupId = await createSplitTransaction(
          {
            type: draft.type,
            amount: signedAmount(draft.type, draft.amount),
            currency: draft.currency,
            occurredAt: draft.occurredAt,
            accountId: draft.accountId ?? (draft.parts[0]?.accountId as string),
            counterAccountId: null,
            categoryId: null,
            note: draft.note,
            counted: true,
            rate: draft.rate,
            baseRate: null,
            received: null,
          },
          draft.payee,
          (draft.parts ?? []).map((part) => ({
            categoryId: part.categoryId,
            accountId: part.accountId,
            amount: toMicros(part.amount),
            note: part.note ?? '',
            income: part.income,
          })),
          table,
          baseCurrency,
        );

        const [first] = await splitGroupQuery(groupId);

        toast(t('ai.saved'), 'success');
        if (first) markSaved(messageId, first.id);
        return;
      }

      const savedId = await createTransaction(
        {
          type: draft.type,
          amount: signedAmount(draft.type, draft.amount),
          currency: draft.currency,
          occurredAt: draft.occurredAt,
          accountId: draft.accountId as string,
          counterAccountId: draft.counterAccountId,
          categoryId: draft.categoryId,
          note: draft.note,
          counted: true,
          rate: draft.rate,
          baseRate: null,
          received:
            draft.type === 'transfer' && draft.received !== null
              ? toMicros(draft.received)
              : null,
        },
        draft.payee,
        table,
        baseCurrency,
      );

      toast(t('ai.saved'), 'success');
      markSaved(messageId, savedId);
    } catch (failure) {
      toast(
        failure instanceof Error ? failure.message : t('ai.noAnswer'),
        'error',
      );
    }
  };

  const send = async (
    asked?: string,
    override?: ChatMode,
    allowed?: boolean,
  ) => {
    const question = (asked ?? said).trim();
    if (question.length === 0) return;

    const using = override ?? mode;
    setSaid('');
    void setMessages([
      ...useChatStore.getState().messages,
      {
        id: newId(),
        at: nowIso(),
        from: 'you',
        text: question,
        ...(allowed ? { allowed: true } : {}),
      },
    ]);
    setBusy(true);

    const state = await readReady();

    if (state.kind !== 'ready') {
      setBusy(false);

      void setMessages([
        ...useChatStore.getState().messages,
        {
          id: newId(),
          at: nowIso(),
          from: 'trouble',
          text: t(
            state.kind === 'noVendor'
              ? 'ai.noVendor'
              : state.kind === 'locked'
                ? 'security.keysLocked'
                : 'ai.needsKey',
          ),
        },
      ]);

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
      mode: using,
      context,
      question,
      history: messages
        .filter((message) => message.from !== 'permission')
        .map((message) => ({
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
            capped: (rows ?? []).length >= LEDGER_DEPTH,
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
          at: nowIso(),
          from: 'trouble',
          text: failure ?? t('ai.noAnswer'),
        },
      ]);

      return;
    }

    const answer = { ok: true as const, value: spoken };

    if (using === 'read' && writeWanted(answer.value)) {
      void setMessages([
        ...useChatStore.getState().messages,
        {
          id: newId(),
          at: nowIso(),
          from: 'permission',
          text: t('ai.needsWrite'),
          request: question,
        },
      ]);

      return;
    }

    const found =
      using === 'read' ? null : readEntryReply(answer.value, context);

    const draft = found
      ? fillGaps(found, (rows ?? [])[0] ?? null, {
          account: prefs.fromLast && prefs.fillsAccount,
          category: prefs.fromLast && prefs.fillsCategory,
        })
      : null;

    const settles = draft !== null && prefs.assistantAutoSave;

    void setMessages([
      ...useChatStore.getState().messages,
      {
        id: newId(),
        at: nowIso(),
        from: 'assistant',
        text: draft
          ? draftSummary(draft)
          : looksLikeJson(answer.value)
            ? t('ai.noAnswer')
            : answer.value.trim(),
        draft: settles ? null : draft,
        cited: [...new Set(cited)],
      },
    ]);

    if (settles) await keep(draft);
  };

  return (
    <View className="flex-1">
      <View
        pointerEvents="none"
        className="absolute inset-0 bg-primary/[0.04]"
      />

      <ScrollView
        ref={scroller}
        className="flex-1"
        contentContainerClassName={LAYOUT.screen}
        contentContainerStyle={{ flexGrow: 1, justifyContent: 'flex-end' }}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() =>
          scroller.current?.scrollToEnd({ animated: true })
        }
        onLayout={() => scroller.current?.scrollToEnd({ animated: true })}
      >
        {messages.map((message) => (
          <FadeIn
            key={message.id}
            style={{
              alignSelf: 'flex-start',
              maxWidth:
                message.from === 'assistant' && message.draft ? '100%' : '92%',
              width:
                message.from === 'assistant' && message.draft
                  ? '100%'
                  : undefined,
              minWidth: '45%',
              marginBottom: 8,
            }}
          >
            <View>
              <Card
                className={cn(
                  message.from === 'you' && 'border-primary/40 bg-secondary',
                )}
              >
                {message.from === 'assistant' && message.draft ? null : (
                  <Text
                    selectable
                    tone={
                      message.from === 'trouble' ? 'destructive' : undefined
                    }
                  >
                    {message.text}
                  </Text>
                )}

                {message.from === 'permission' ? (
                  <View className="flex-row gap-2 pt-3">
                    <View className="flex-1">
                      <Button
                        variant="outline"
                        label={t('ai.allowOnce')}
                        onPress={() => {
                          forget(message.id);
                          void send(message.request, 'write', true);
                        }}
                      />
                    </View>

                    <View className="flex-1">
                      <Button
                        label={t('ai.alwaysAuto')}
                        onPress={() => {
                          setMode('auto');
                          forget(message.id);
                          void send(message.request, 'auto', true);
                        }}
                      />
                    </View>
                  </View>
                ) : null}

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
                        counterAccountName:
                          (accounts ?? []).find(
                            (row) => row.id === message.draft?.counterAccountId,
                          )?.name ?? null,
                      }}
                    />

                    {(message.draft.parts ?? []).length > 1 ? (
                      <DraftParts
                        parts={message.draft.parts}
                        faces={message.draft.parts.map((part) => {
                          const category = (categories ?? []).find(
                            (row) => row.id === part.categoryId,
                          );

                          const account = (accounts ?? []).find(
                            (row) => row.id === part.accountId,
                          );

                          return {
                            accountCurrency: account?.currency ?? null,
                            rate: account
                              ? rateBetween(
                                  message.draft?.currency ?? baseCurrency,
                                  account.currency,
                                  table,
                                )
                              : 1,
                            categoryName: category?.name ?? null,
                            categoryIcon: category?.icon ?? null,
                            categoryColor: category?.color ?? null,
                            accountName: account?.name ?? null,
                          };
                        })}
                        total={message.draft.amount}
                        currency={message.draft.currency}
                        locale={i18n.language}
                      />
                    ) : null}

                    <View className="flex-row items-center justify-end gap-2 pt-2">
                      <Text variant="caption">
                        {message.draft.occurredAt.slice(0, 10)}
                      </Text>
                    </View>

                    {missingIn(message.draft).length > 0 ? (
                      <Text variant="caption" tone="destructive">
                        {t('ai.missing', {
                          fields: missingIn(message.draft)
                            .map((key) => t(key))
                            .join(', '),
                        })}
                      </Text>
                    ) : null}

                    {message.saved ? null : (
                      <View className="flex-row gap-2">
                        <View className="flex-1">
                          <Button
                            variant="outline"
                            label={t('common.edit')}
                            onPress={() =>
                              router.push({
                                pathname: '/transaction/new',
                                params: {
                                  type: message.draft?.type ?? 'expense',
                                  amount: String(message.draft?.amount ?? ''),
                                  currency:
                                    message.draft?.currency ?? baseCurrency,
                                  payee:
                                    message.draft?.payee ??
                                    message.draft?.note ??
                                    '',
                                  note: message.draft?.payee
                                    ? (message.draft?.note ?? '')
                                    : '',
                                  occurredAt: message.draft?.occurredAt ?? '',
                                  accountId: message.draft?.accountId ?? '',
                                  counterAccountId:
                                    message.draft?.counterAccountId ?? '',
                                  categoryId: message.draft?.categoryId ?? '',
                                  rate: String(message.draft?.rate ?? ''),
                                  received: String(
                                    message.draft?.received ?? '',
                                  ),
                                  parts: JSON.stringify(
                                    message.draft?.parts ?? [],
                                  ),
                                },
                              })
                            }
                          />
                        </View>

                        <View className="flex-1">
                          <Button
                            label={t('common.save')}
                            onPress={() => void keep(message.draft, message.id)}
                          />
                        </View>
                      </View>
                    )}
                  </View>
                ) : null}

                {message.from === 'assistant' && message.saved ? (
                  <View className="gap-2 pt-3">
                    {message.savedId ? (
                      <Button
                        variant="outline"
                        label={t('transactions.view')}
                        onPress={() =>
                          router.push(`/transaction/${message.savedId ?? ''}`)
                        }
                      />
                    ) : null}
                  </View>
                ) : null}

                <View className="flex-row items-center gap-2 pt-2">
                  {message.at ? (
                    <Text variant="caption" className="flex-1">
                      {clockOf(message.at, i18n.language)}
                    </Text>
                  ) : (
                    <View className="flex-1" />
                  )}

                  {message.from === 'you' && message.allowed ? (
                    <Text variant="caption" tone="primary">
                      {t('ai.allowed')}
                    </Text>
                  ) : null}
                </View>
              </Card>
            </View>
          </FadeIn>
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
        pointerEvents={pickingMode ? 'auto' : 'none'}
        className="absolute inset-0 bg-black/40"
        style={{ zIndex: 10, opacity: menuFade }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
          onPress={() => setPickingMode(false)}
          className="flex-1"
        />
      </Animated.View>

      <View
        className={cn(
          'absolute left-0 right-0 top-3 items-start',
          LAYOUT.screenX,
        )}
        style={{ zIndex: 20, elevation: 8 }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t(MODE_LABELS[mode])}
          disabled={!ready}
          onPress={() => setPickingMode((was) => !was)}
          className={cn(
            'h-10 flex-row items-center gap-2 rounded-full border border-border bg-card px-3 active:opacity-70',
            !ready && 'opacity-60',
          )}
        >
          <Icon
            name={MODE_ICONS[mode]}
            size={16}
            color={ready ? theme.primary : theme.mutedForeground}
          />
          <Text variant="label">{t(MODE_LABELS[mode])}</Text>
          <Icon
            name={pickingMode ? 'ChevronUp' : 'ChevronDown'}
            size={16}
            color={theme.mutedForeground}
          />
        </Pressable>

        <Animated.View
          pointerEvents={pickingMode ? 'auto' : 'none'}
          className="mt-2"
          style={{
            opacity: menuFade,
            transform: [
              {
                translateY: menuFade.interpolate({
                  inputRange: [0, 1],
                  outputRange: [-8, 0],
                }),
              },
            ],
          }}
        >
          <View className="overflow-hidden rounded-lg border border-border bg-card">
            {chatModes.map((value) => (
              <Pressable
                key={value}
                accessibilityRole="button"
                accessibilityState={{ selected: value === mode }}
                onPress={() => {
                  setMode(value);
                  setPickingMode(false);
                }}
                className="flex-row items-center gap-3 px-4 py-3 active:opacity-70"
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
        </Animated.View>
      </View>

      <Animated.View
        style={{ paddingBottom: Animated.add(room, 16 + (space ?? 0)) }}
        className={cn(
          'border-t border-border bg-background pt-3',
          LAYOUT.screenX,
        )}
      >
        <View className="flex-row items-end gap-2">
          <View className="flex-1">
            <Input
              value={said}
              autoFocus={false}
              multiline
              editable={ready}
              placeholder={t(ready ? 'ai.ask' : 'ai.needsKey')}
              className={cn(!ready && 'border-transparent bg-muted opacity-60')}
              onChangeText={setSaid}
            />
          </View>

          <MicButton
            label={t(dictation.listening ? 'ai.listening' : 'ai.dictate')}
            listening={dictation.listening}
            hearing={dictation.hearing}
            shown={said.trim().length === 0}
            onPress={() => {
              if (dictation.listening) {
                void dictation.stop();
                return;
              }

              void dictation.start();
            }}
          />

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('ai.send')}
            disabled={!ready || busy || said.trim().length === 0}
            onPress={() => void send()}
            className={cn(
              'h-13 w-13 items-center justify-center rounded-lg active:opacity-70',
              busy || said.trim().length === 0 || !ready
                ? 'bg-muted'
                : 'bg-primary',
              !ready && 'opacity-60',
            )}
          >
            {busy ? (
              <Loader size={20} />
            ) : (
              <Icon
                name="SendHorizontal"
                size={20}
                color={
                  !ready || said.trim().length === 0
                    ? theme.mutedForeground
                    : theme.background
                }
              />
            )}
          </Pressable>
        </View>
      </Animated.View>

      <Animated.View style={{ height: keyboardHeight }} />
    </View>
  );
};
