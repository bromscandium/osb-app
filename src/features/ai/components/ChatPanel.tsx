import { budgetName } from '@/features/budgets/domain/budget-name';
import { useQuery } from '@tanstack/react-query';
import { useLiveData } from '@/hooks/useLiveData';
import { useIsFocused } from 'expo-router';
import { Fragment, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Animated,
  Keyboard,
  ScrollView,
  View,
  type ScrollViewInstance,
} from 'react-native';

import { useToast } from '@/components/overlays/Toast';
import { LAYOUT } from '@/config/spacing';
import { READY, readReady } from '@/features/ai/domain/choice';
import { dayHeading } from '@/features/transactions/domain/grouping';
import {
  dayStarts,
  sendsDigest,
  type ChatMessage,
  type ChatMode,
  type PermissionMessage,
} from '@/features/ai/domain/chat';
import {
  balancesOf,
  dueRowsOf,
  schedulesOf,
  historyOf,
  namedAccounts,
  namedCategories,
  replyText,
  tagsOf,
} from '@/features/ai/domain/panel';
import { ChatBubble } from '@/features/ai/components/ChatBubble';
import {
  readEntryReply,
  type EntryContext,
  type EntryReply,
} from '@/features/ai/domain/entry';
import { fillGaps } from '@/features/ai/domain/fill-gaps';
import { writeWanted } from '@/features/ai/domain/permission';
import { systemFor, userFor } from '@/features/ai/domain/prompt';
import { toolsFor } from '@/features/ai/domain/tools';
import {
  AI_FAILURE_LABELS,
  askSteadily,
  type Answered,
} from '@/features/ai/domain/steady-ask';
import { accountListQuery } from '@/lib/db/repositories/accounts';
import { categoryListQuery } from '@/lib/db/repositories/categories';
import {
  LEDGER_DEPTH,
  draftRowsQuery,
  transactionSummaryQuery,
  createSplitTransaction,
  createTransaction,
  splitGroupQuery,
} from '@/lib/db/repositories/transactions';
import { newId } from '@/lib/id';
import { nowIso } from '@/lib/time';
import { cn } from '@/lib/cn';
import { useAppearanceStore } from '@/store/appearance';
import { useChatModeStore } from '@/store/chat-mode';
import { useChatStore } from '@/store/chat';
import { useTransactionPrefs } from '@/store/transaction-prefs';
import { useFormattingStore } from '@/store/formatting';
import { useKeyboardLift } from '@/hooks/useKeyboardLift';
import { converse, converseInTurns } from '../domain/conversation';
import type { Reply } from '../domain/tools';
import type { TranslationKey } from '@/lib/i18n/keys';
import type { ProviderResult } from '@/lib/providers/types';
import { runTool } from '../domain/tool-answers';
import {
  proposalFor,
  proposedText,
  proposes,
  type Proposal,
} from '../domain/proposal';
import { useProposals } from '@/features/ai/hooks/useProposals';
import { budgetListQuery } from '@/lib/db/repositories/budgets';
import { recurrenceListQuery } from '@/lib/db/repositories/recurrences';
import { readBudgets } from '@/features/budgets/domain/state';
import { rateBetween } from '@/features/rates/domain/api';
import { useRatesStore } from '@/store/rates';
import { type CitedFace } from '@/features/ai/components/CitedTransactions';
import { microsFromRaw } from '@/lib/money';
import { tagLinkQuery } from '@/lib/db/repositories/tag-links';
import { tagListQuery } from '@/lib/db/repositories/tags';
import { useDictation } from '@/features/ai/hooks/useDictation';
import {
  Composer,
  DayDivider,
  Greeting,
  ModeMenu,
  StepNote,
} from '@/features/ai/components/ChatPanelParts';
import { DailyDigestCard } from '@/features/digest/components/DailyDigestCard';
import {
  entryOf,
  isSplit,
  keepBlocker,
  splitEntryOf,
  splitPartsOf,
} from '@/features/ai/domain/keep';

const MAX_TOKENS = 4096;

const failureText = (
  t: (key: TranslationKey, options?: Record<string, string>) => string,
  answered: Answered<unknown>,
  chosen: string,
): string =>
  answered.fellBack
    ? t('ai.errors.noneAnswered', { model: chosen, fallback: answered.model })
    : answered.result.ok
      ? ''
      : [
          t(AI_FAILURE_LABELS[answered.result.error.kind]),
          answered.result.error.detail,
        ]
          .filter(Boolean)
          .join(' · ');
const SHOWN_MESSAGES = 24;

const TROUBLE_LABELS = {
  refused: 'ai.micRefused',
  failed: 'ai.micFailed',
  nothing: 'ai.micNothing',
  noVendor: 'ai.needsKey',
} as const;

const SOFT_TROUBLE = ['nothing'];

const lookOf = (held: {
  themeMode: string;
  accent: string;
  saturation: string;
  surfaceMode: string;
}) => ({
  theme: held.themeMode,
  accent: held.accent,
  saturation: held.saturation,
  surface: held.surfaceMode,
});

const listed = <T,>(rows: readonly T[] | undefined): readonly T[] => rows ?? [];

export const ChatPanel = () => {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const baseCurrency = useFormattingStore((state) => state.baseCurrency);
  const focused = useIsFocused();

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
    ['transactions', 'accounts', 'categories', 'items', 'transaction_items'],
    [],
    { enabled: focused },
  );
  const { data: drafts } = useLiveData(
    () => draftRowsQuery(),
    ['transactions', 'accounts', 'categories', 'items', 'transaction_items'],
    [],
    { enabled: focused },
  );
  const { data: budgets } = useLiveData(
    () => budgetListQuery(),
    ['budgets', 'categories', 'accounts'],
  );
  const { data: recurring } = useLiveData(
    () => recurrenceListQuery(),
    ['recurrences'],
  );
  const { data: tagRows } = useLiveData(() => tagListQuery(), ['tags']);
  const { data: tagLinks } = useLiveData(
    () => tagLinkQuery(),
    ['transaction_tags', 'tags'],
  );
  const table = useRatesStore((store) => store.table);

  const mode = useChatModeStore((state) => state.mode);
  const setMode = useChatModeStore((state) => state.setMode);
  const [said, setSaid] = useState('');
  const [busy, setBusy] = useState(false);
  const pickingMode = useChatModeStore((state) => state.picking);
  const setPickingMode = useChatModeStore((state) => state.setPicking);
  const messages = useChatStore((state) => state.messages);
  const setMessages = useChatStore((state) => state.setMessages);
  const [step, setStep] = useState<'thinking' | 'looking' | null>(null);
  const scroller = useRef<ScrollViewInstance>(null);
  const [landed, setLanded] = useState(false);
  const { height: keyboardHeight, room } = useKeyboardLift(12);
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
      const row = [...(rows ?? []), ...(drafts ?? [])].find(
        (entry) => entry.id === id,
      );
      if (!row) return [];

      return [
        {
          id: row.id,
          type: row.type,
          title: row.itemsLine ?? row.categoryName ?? row.note ?? '—',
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

  const keepSplit = async (draft: EntryReply) => {
    const groupId = await createSplitTransaction({
      values: splitEntryOf(draft),
      itemsLine: draft.payee,
      parts: splitPartsOf(draft),
      table,
      baseCurrency,
    });
    const [first] = await splitGroupQuery(groupId);

    return first?.id;
  };

  const keep = async (
    draft: EntryReply | null | undefined,
    messageId?: string,
  ) => {
    if (!draft) return;

    const blocker = keepBlocker(draft);

    if (blocker) {
      toast(t(blocker), 'error');
      return;
    }

    try {
      const savedId = isSplit(draft)
        ? await keepSplit(draft)
        : await createTransaction({
            values: entryOf(draft),
            itemsLine: draft.payee,
            table,
            baseCurrency,
          });

      toast(t('ai.saved'), 'success');
      if (savedId) markSaved(messageId, savedId);
    } catch (failure) {
      toast(
        failure instanceof Error ? failure.message : t('ai.noAnswer'),
        'error',
      );
    }
  };

  const post = (message: ChatMessage) =>
    void setMessages([...useChatStore.getState().messages, message]);

  const contextFor = (now: Date): EntryContext => ({
    today: now.toISOString(),
    baseCurrency,
    language: i18n.language,
    categories: namedCategories(categories ?? []),
    accounts: namedAccounts(accounts ?? []),
  });

  const budgetRowsOf = (now: Date) =>
    readBudgets(budgets ?? [], rows ?? [], {
      names: (budget) => budgetName(budget, t),
      baseCurrency,
      rateTo: (currency) => rateBetween(currency, baseCurrency, table),
      today: now,
    }).map((reading) => ({
      name: reading.name,
      limit: reading.limit,
      spent: Number(reading.spent),
    }));

  const ledgerFor = (now: Date) => ({
    rows: listed(rows) as never,
    drafts: listed(drafts) as never,
    capped: listed(rows).length >= LEDGER_DEPTH,
    accounts: balancesOf(listed(accounts)),
    budgets: budgetRowsOf(now),
    due: dueRowsOf(listed(recurring), baseCurrency),
    schedules: schedulesOf(listed(recurring), {
      accounts: listed(accounts),
      categories: listed(categories),
      baseCurrency,
    }),
    labels: {
      categories: listed(categories).map((row) => row.name),
      tags: listed(tagRows).map((row) => row.name),
    },
    look: lookOf(useAppearanceStore.getState()),
    rates: table?.rates ?? {},
    tags: tagsOf(listed(tagLinks)),
  });

  const draftFrom = (
    spoken: string,
    using: ChatMode,
    context: EntryContext,
  ): EntryReply | null => {
    if (using === 'read') return null;

    const found = readEntryReply(spoken, context);
    if (!found) return null;

    return fillGaps(found, (rows ?? [])[0] ?? null, {
      account: prefs.fromLast && prefs.fillsAccount,
      category: prefs.fromLast && prefs.fillsCategory,
    });
  };

  const settle = async (
    spoken: string | null,
    {
      using,
      question,
      context,
      failure,
      cited,
      proposals,
    }: {
      using: ChatMode;
      question: string;
      context: EntryContext;
      failure: string | null;
      cited: readonly string[];
      proposals: readonly Proposal[];
    },
  ) => {
    if (spoken === null) {
      post({
        id: newId(),
        at: nowIso(),
        from: 'trouble',
        text: failure ?? t('ai.noAnswer'),
      });

      return;
    }

    if (using === 'read' && writeWanted(spoken)) {
      post({
        id: newId(),
        at: nowIso(),
        from: 'permission',
        text: t('ai.needsWrite'),
        request: question,
      });

      return;
    }

    const draft = draftFrom(spoken, using, context);
    const settles = draft !== null && prefs.assistantAutoSave;

    post({
      id: newId(),
      at: nowIso(),
      from: 'assistant',
      text: replyText(draft, spoken, t('ai.noAnswer')),
      draft: settles ? null : draft,
      cited: [...new Set(cited)],
      ...(proposals.length > 0 ? { proposals } : {}),
    });

    if (settles) await keep(draft);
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
    post({
      id: newId(),
      at: nowIso(),
      from: 'you',
      text: question,
      ...(allowed ? { allowed: true } : {}),
    });
    setBusy(true);

    const state = await readReady();

    if (state.kind !== 'ready') {
      setBusy(false);

      post({
        id: newId(),
        at: nowIso(),
        from: 'trouble',
        text: t(state.kind === 'noVendor' ? 'ai.noVendor' : 'ai.needsKey'),
      });

      return;
    }

    const now = new Date();
    const context = contextFor(now);

    const asking = {
      mode: using,
      context,
      question,
      history: historyOf(messages),
    };

    let failure: string | null = null;
    const cited: string[] = [];
    const proposals: Proposal[] = [];

    setStep('thinking');

    const { vendor } = state.choice;
    const talk = vendor.converse;
    const native = talk !== undefined && sendsDigest(asking.mode);
    const prompt = { ...asking, native };

    const steady = async <T,>(
      ask: (model: string) => Promise<ProviderResult<T>>,
    ): Promise<T | null> => {
      const answered = await askSteadily(
        ask,
        state.choice.model,
        vendor.fallback,
      );

      if (answered.result.ok) return answered.result.value;

      failure = failureText(t, answered, state.choice.model);

      return null;
    };

    const run = (reply: Reply) => {
      if (reply.kind !== 'call') return t('ai.unknownTool');

      const settings = {
        baseCurrency,
        uncategorised: t('categories.other'),
        today: now.toISOString().slice(0, 10),
      };

      if (proposes(reply.call.tool)) {
        const proposal = proposalFor(
          reply.call,
          ledgerFor(now),
          settings,
          newId(),
        );
        if (proposal) proposals.push(proposal);

        return proposedText(proposal);
      }

      const answer = runTool(reply.call, ledgerFor(now), settings);

      cited.push(...answer.cited);

      return answer.text;
    };

    const settled = () => (proposals.length > 0 ? t('ai.proposedCard') : null);

    const spoken =
      native && talk
        ? await converseInTurns(userFor(prompt), {
            onStep: setStep,
            run,
            settled,
            step: (turns) =>
              steady((model) =>
                talk(state.key, model, {
                  system: systemFor(prompt),
                  turns,
                  maxTokens: MAX_TOKENS,
                  tools: toolsFor(asking.mode === 'read'),
                }),
              ),
          })
        : await converse(userFor(prompt), {
            onStep: setStep,
            run,
            settled,
            ask: (user) =>
              steady((model) =>
                vendor.ask(state.key, model, {
                  system: systemFor(prompt),
                  user,
                  maxTokens: MAX_TOKENS,
                  ...(sendsDigest(asking.mode)
                    ? { tools: toolsFor(asking.mode === 'read') }
                    : {}),
                }),
              ),
          });

    setBusy(false);
    setStep(null);

    await settle(spoken, {
      using,
      question,
      context,
      failure,
      cited,
      proposals,
    });
  };

  const allowOnce = (message: PermissionMessage) => {
    forget(message.id);
    void send(message.request, 'write', true);
  };

  const alwaysAuto = (message: PermissionMessage) => {
    setMode('auto');
    forget(message.id);
    void send(message.request, 'auto', true);
  };

  const shown = messages.slice(-SHOWN_MESSAGES);
  const starts = dayStarts(shown);
  const formatDay = dayHeading(i18n.language);

  const proposing = useProposals(
    categories ?? [],
    accounts ?? [],
    listed(tagRows),
    baseCurrency,
  );

  const rateTo = (from: string, to: string) => rateBetween(from, to, table);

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
        style={{ opacity: landed ? 1 : 0 }}
        onContentSizeChange={() => {
          scroller.current?.scrollToEnd({ animated: landed });
          setLanded(true);
        }}
      >
        {shown.map((message) => (
          <Fragment key={message.id}>
            {starts.has(message.id) ? (
              <DayDivider label={formatDay(starts.get(message.id) ?? '')} />
            ) : null}

            <ChatBubble
              message={message}
              categories={categories ?? []}
              accounts={accounts ?? []}
              rateTo={rateTo}
              facesFor={facesFor}
              onAllowOnce={allowOnce}
              onAlwaysAuto={alwaysAuto}
              onKeep={(draft, messageId) => void keep(draft, messageId)}
              onApply={(proposal, messageId) =>
                void proposing.apply(proposal, messageId)
              }
              onCancel={proposing.cancel}
            />
          </Fragment>
        ))}

        {step ? <StepNote step={step} /> : null}

        {messages.length === 0 ? <DailyDigestCard /> : null}
        {messages.length === 0 ? <Greeting /> : null}
      </ScrollView>

      <ModeMenu
        fade={menuFade}
        picking={pickingMode}
        onClose={() => setPickingMode(false)}
      />

      <Animated.View
        style={{ paddingBottom: Animated.add(room, 16) }}
        className={cn(
          'border-t border-border bg-background pt-3',
          LAYOUT.screenX,
        )}
      >
        <Composer
          said={said}
          ready={ready}
          busy={busy}
          dictation={dictation}
          onSay={setSaid}
          onSend={() => void send()}
        />
      </Animated.View>

      <Animated.View style={{ height: keyboardHeight }} />
    </View>
  );
};
