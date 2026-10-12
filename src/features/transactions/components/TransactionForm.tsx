import { useEffect, useMemo, useRef, useState } from 'react';

import { useLedgerOptions } from '@/hooks/useLedgerOptions';
import { TransactionAmountFields } from './TransactionAmountFields';
import { TransactionDetailFields } from './TransactionDetailFields';
import { allItemsIn, asItems, itemsIn, tidyItems } from '../domain/items';
import { pricesAsMicros } from '../domain/item-prices';
import { TransactionItemField } from './TransactionItemField';
import { useTranslation } from 'react-i18next';
import { Animated, View } from 'react-native';

import { useKeyboardLift } from '@/hooks/useKeyboardLift';

import { Stack } from '@/components/layout/Stack';

import { SplitEditor } from './SplitEditor';
import {
  emptyPart,
  isBalanced,
  usableParts,
  type SplitPart,
} from '../domain/split';
import { newId } from '@/lib/id';
import {
  fromMicros,
  microsFromRaw,
  parseAmountInput,
  toMicros,
} from '@/lib/money';
import { tagIdsForTransaction } from '@/lib/db/repositories/tags';
import { useTransactionPrefs } from '@/store/transaction-prefs';
import {
  suggestionsFor,
  type PastTransaction,
  type Suggestion,
} from '../domain/suggestions';

import { Segmented } from '@/components/choice/Segmented';
import { useTheme } from '@/lib/theme';
import { useSquare } from '@/hooks/useSquare';
import { STATUS_MARKS } from '../domain/status';
import { isSectionKind } from '../domain/kind-sections';
import { Section } from '@/components/rows/Section';
import {
  draftSchema,
  parsedRate,
  requiresCategory,
  toTransactionValues,
  defaultNegative,
  type TransactionDraft,
} from '../domain/draft';
import { transactionTypes, type TransactionType } from '@/lib/db';
import type { TransactionStatus } from '@/lib/db/schema/transactions';
import { sameParts, sameValues } from '@/features/transactions/domain/dirty';
import type { EntryReply } from '@/features/ai/domain/entry';
import type { ReceiptItem } from '@/features/ai/domain/receipt';
import { rateBetween } from '@/features/rates/domain/api';
import { asOneChange } from '@/lib/db/changes';
import { Saving } from '@/components/feedback/Saving';
import { useRatesStore } from '@/store/rates';
import { useFormattingStore } from '@/store/formatting';

export interface FormState {
  type: TransactionType;
  amount: string;
  currency: string;
  occurredAt: string;
  accountId: string | null;
  counterAccountId: string | null;
  categoryId: string | null;
  itemsLine: string;
  itemPrices: string[];
  note: string;
  counted: boolean;
  negative: boolean;
  rate: string;
  baseRate: string;
  received: string;
  fee: string;
  feeCurrency: string;
  status: TransactionStatus;
}

interface Props {
  initial: FormState;
  onSubmit: (
    values: ReturnType<typeof toTransactionValues>,
    itemsLine: string | null,
    status: TransactionStatus,
  ) => Promise<void>;
  tagIds?: readonly string[];
  onTagsChange?: (ids: string[]) => void;
  onAttach?: () => void;
  attachments?: React.ReactNode;
  attachmentCount?: number;
  past?: readonly PastTransaction[];
  startsFromLast?: boolean;
  initialSplit?: boolean;
  initialParts?: readonly SplitPart[];
  bindSubmit?: (submit: (status?: TransactionStatus) => Promise<void>) => void;
  onDirtyChange?: (dirty: boolean) => void;
  onSaved?: () => void;
  bindFill?: (fill: (draft: EntryReply) => void) => void;
  bindAppend?: (append: (items: readonly ReceiptItem[]) => void) => void;
  below?: React.ReactNode;
  after?: React.ReactNode;
  onSubmitSplit?: (
    values: ReturnType<typeof toTransactionValues>,
    itemsLine: string | null,
    parts: readonly SplitPart[],
    status: TransactionStatus,
  ) => Promise<void>;
}

const HIDDEN_TYPES: readonly TransactionType[] = ['opening', 'correction'];

const EDITABLE_TYPES = transactionTypes.filter(
  (type) => !HIDDEN_TYPES.includes(type),
);

const ISSUE_KEYS = {
  transferNeedsCounterAccount:
    'transactions.errors.transferNeedsCounterAccount',
  transferNeedsTwoAccounts: 'transactions.errors.transferNeedsTwoAccounts',
} as const;

export const TransactionForm = ({
  initial,
  onSubmit,
  below,
  after,
  onSubmitSplit,
  onSaved,
  tagIds = [],
  onTagsChange,
  onAttach,
  attachments,
  attachmentCount = 0,
  past = [],
  startsFromLast = false,
  initialSplit = false,
  initialParts,
  bindSubmit,
  onDirtyChange,
  bindFill,
  bindAppend,
}: Props) => {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const square = useSquare();

  const [scanned, setScanned] = useState<number[]>([]);
  const [split, setSplit] = useState(initialSplit);
  const [parts, setParts] = useState<SplitPart[]>(() => [
    ...(initialParts ?? [
      emptyPart(newId(), initial.type === 'income'),
      emptyPart(newId(), initial.type === 'income'),
    ]),
  ]);
  const [form, setForm] = useState<FormState>(initial);
  const [even, setEven] = useState(false);
  const beforeEven = useRef<Map<string, string>>(new Map());

  const changeEven = (wanted: boolean) => {
    if (wanted) {
      beforeEven.current = new Map(
        parts.map((part) => [part.key, part.amount]),
      );
      setEven(true);

      return;
    }

    setEven(false);
    setParts((held) =>
      held.map((part) => ({
        ...part,
        amount: beforeEven.current.get(part.key) ?? '',
      })),
    );
  };
  const [pristine] = useState(() => ({ form: initial, split, parts }));
  const { height: keyboardHeight } = useKeyboardLift(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [touchedCurrency, setTouchedCurrency] = useState(false);

  const parsedAmount = toMicros(
    Math.abs(Number(form.amount.replace(',', '.'))) || 0,
  );

  const signedAmount = microsFromRaw(
    (form.type === 'income' ? 1 : -1) * Number(parsedAmount),
  );

  const {
    accountOptions,
    accountSections,
    categorySections,
    currencyOptions,
    tagOptions,
    items,
  } = useLedgerOptions({
    kind: form.type === 'income' ? 'income' : 'expense',
  });

  const accountCurrency =
    accountOptions.find((option) => option.value === form.accountId)?.hint ??
    null;

  const counterCurrency =
    accountOptions.find((option) => option.value === form.counterAccountId)
      ?.hint ?? null;

  const table = useRatesStore((state) => state.table);
  const baseCurrency = useFormattingStore((state) => state.baseCurrency);

  const suggestedRate = rateBetween(
    form.currency,
    accountCurrency ?? form.currency,
    table,
  );

  const suggestedBaseRate = rateBetween(form.currency, baseCurrency, table);

  const suggestedCounterRate = rateBetween(
    form.currency,
    counterCurrency ?? form.currency,
    table,
  );

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: '' }));
  };

  const applyPayeeDefault = (name: string) => {
    if (form.categoryId) return;

    const match = items.find(
      (payee) => payee.name.toLowerCase() === name.trim().toLowerCase(),
    );

    if (match?.defaultCategoryId) update('categoryId', match.defaultCategoryId);
  };

  const prefs = useTransactionPrefs();

  const suggestions = useMemo(
    () => (prefs.suggestItems ? suggestionsFor(form.itemsLine, past) : []),
    [prefs.suggestItems, form.itemsLine, past],
  );

  const takeSuggestion = (suggestion: Suggestion) => {
    update(
      'itemsLine',
      prefs.separateItems
        ? asItems(itemsIn(form.itemsLine), suggestion.name)
        : suggestion.name,
    );

    if (prefs.fillsAmount) {
      update('amount', String(fromMicros(microsFromRaw(suggestion.amount))));
    }

    if (prefs.fillsCurrency) {
      setTouchedCurrency(true);
      update('currency', suggestion.currency);
    }

    if (prefs.fillsAccount && suggestion.accountId) {
      update('accountId', suggestion.accountId);
    }

    if (prefs.fillsCategory && suggestion.categoryId) {
      update('categoryId', suggestion.categoryId);
    }

    if (prefs.fillsNote && suggestion.note) {
      update('note', suggestion.note);
    }

    if (prefs.fillsTags && onTagsChange) {
      void tagIdsForTransaction(suggestion.id).then((ids) => {
        if (ids.length > 0) onTagsChange([...ids]);
      });
    }
  };

  const [seeded, setSeeded] = useState(false);

  useEffect(() => {
    if (seeded || !startsFromLast || !prefs.hydrated || !prefs.fromLast) return;

    const last = past[0];
    if (!last) return;

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSeeded(true);

    setForm((current) => ({
      ...current,
      amount:
        prefs.fillsAmount && !current.amount
          ? String(fromMicros(microsFromRaw(Math.abs(last.amount))))
          : current.amount,
      currency: prefs.fillsCurrency ? last.currency : current.currency,
      accountId: prefs.fillsAccount ? last.accountId : current.accountId,
      categoryId: prefs.fillsCategory ? last.categoryId : current.categoryId,
      note: prefs.fillsNote && !current.note ? (last.note ?? '') : current.note,
    }));

    if (prefs.fillsTags && onTagsChange) {
      void tagIdsForTransaction(last.id).then((ids) => {
        if (ids.length > 0) onTagsChange([...ids]);
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seeded, startsFromLast, prefs, past]);

  const submit = async (asStatus?: TransactionStatus) => {
    if (saving) return;

    const amount = parseAmountInput(form.amount);

    if (amount === null || amount < 0) {
      setErrors({ amount: t('transactions.errors.amount') });
      return;
    }

    const splitting = split && Boolean(onSubmitSplit);
    const held = splitting
      ? (usableParts(parts).find((part) => part.accountId)?.accountId ?? null)
      : form.accountId;

    if (!held) {
      setErrors({ accountId: t('transactions.errors.account') });
      return;
    }

    if (!form.itemsLine.trim()) {
      setErrors({ itemsLine: t('transactions.errors.item') });
      return;
    }

    if (!splitting && requiresCategory(form.type) && !form.categoryId) {
      setErrors({ categoryId: t('transactions.errors.category') });
      return;
    }

    const draft: TransactionDraft = {
      type: form.type,
      amount,
      currency: form.currency,
      occurredAt: form.occurredAt,
      accountId: held,
      counterAccountId: form.counterAccountId,
      categoryId: form.categoryId,
      itemsLine: tidyItems(form.itemsLine) || null,
      note: form.note || null,
      counted: form.counted,
      negative: form.negative,
      rate: parsedRate(form.rate),
      baseRate: parsedRate(form.baseRate),
      received: parsedRate(form.received),
      fee: parseAmountInput(form.fee),
      feeCurrency: form.feeCurrency || accountCurrency || form.currency,
    };

    const parsed = draftSchema.safeParse(draft);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      const key = ISSUE_KEYS[issue?.message as keyof typeof ISSUE_KEYS];

      setErrors({
        [String(issue?.path[0] ?? 'amount')]: key
          ? t(key)
          : t('transactions.errors.amount'),
      });
      return;
    }

    const values = {
      ...toTransactionValues(parsed.data),
      itemPrices: pricesAsMicros(form.itemPrices),
    };

    if (splitting && onSubmitSplit) {
      const chosen = usableParts(parts);

      if (chosen.length === 0 || !isBalanced(signedAmount, chosen)) {
        setErrors({ amount: t('transactions.errors.split') });
        return;
      }

      if (chosen.some((part) => !part.accountId)) {
        setErrors({ accountId: t('transactions.errors.account') });
        return;
      }

      setSaving(true);

      try {
        await asOneChange(() =>
          onSubmitSplit(
            values,
            tidyItems(form.itemsLine) || null,
            chosen,
            asStatus ?? form.status,
          ),
        );
      } finally {
        setSaving(false);
      }

      onSaved?.();

      return;
    }

    setSaving(true);

    try {
      await asOneChange(() =>
        onSubmit(
          values,
          tidyItems(form.itemsLine) || null,
          asStatus ?? form.status,
        ),
      );
    } finally {
      setSaving(false);
    }

    onSaved?.();
  };

  const dirty =
    !sameValues(form, pristine.form) ||
    split !== pristine.split ||
    (split && !sameParts(parts, pristine.parts));

  useEffect(() => {
    onDirtyChange?.(dirty);
  }, [dirty, onDirtyChange]);

  bindSubmit?.(submit);

  bindAppend?.((items) => {
    if (items.length === 0) return;

    setForm((current) => {
      const held = allItemsIn(current.itemsLine);
      const prices = [...current.itemPrices];

      while (prices.length < held.length) prices.push('');

      for (const item of items) {
        prices.push(item.amount === null ? '' : String(item.amount));
      }

      return {
        ...current,
        itemsLine: asItems([...held, ...items.map((one) => one.name)], ''),
        itemPrices: prices,
      };
    });

    setScanned((at) => {
      const held = allItemsIn(form.itemsLine).length;

      return [...at, ...items.map((_, index) => held + index)];
    });
  });

  bindFill?.((draft) =>
    setForm((current) => ({
      ...current,
      type: draft.type,
      amount: String(draft.amount),
      currency: draft.currency,
      occurredAt: draft.occurredAt,
      accountId: draft.accountId ?? current.accountId,
      counterAccountId: draft.counterAccountId ?? current.counterAccountId,
      categoryId: draft.categoryId ?? current.categoryId,
      rate: draft.rate === null ? current.rate : String(draft.rate),
      received:
        draft.received === null ? current.received : String(draft.received),
      itemsLine: draft.payee ?? current.itemsLine,
      itemPrices: draft.itemPrices ? [...draft.itemPrices] : current.itemPrices,
      note: draft.note ?? current.note,
    })),
  );

  return (
    <Stack>
      <Saving visible={saving} />

      <View className="flex-row gap-2">
        <View className="flex-1">
          <Segmented
            value={form.type}
            onChange={(value) => {
              update('type', value);
              update('negative', defaultNegative(value));
            }}
            options={EDITABLE_TYPES.map((type) => ({
              value: type,
              label: t(`transactions.type.${type}`),
              tint: isSectionKind(type) ? theme[type] : undefined,
            }))}
          />
        </View>

        <View style={{ width: square(120).width }}>
          <Segmented
            value={form.status}
            onChange={(status) => update('status', status)}
            options={STATUS_MARKS.map((mark) => ({
              value: mark.status,
              label: t(mark.labelKey),
              icon: mark.icon,
              tint: theme[mark.tone],
            }))}
          />
        </View>
      </View>

      <Section>
        <TransactionItemField
          value={form.itemsLine}
          prices={form.itemPrices}
          scanned={scanned}
          onPrices={(itemPrices) => update('itemPrices', itemPrices)}
          onDropped={(gone) =>
            setScanned((at) =>
              at
                .filter((one) => one !== gone)
                .map((one) => (one > gone ? one - 1 : one)),
            )
          }
          error={errors.itemsLine}
          separate={prefs.separateItems}
          suggestions={suggestions}
          onChange={(value) => update('itemsLine', value)}
          onBlur={() => applyPayeeDefault(form.itemsLine)}
          onSuggestion={takeSuggestion}
        />
      </Section>

      <Section>
        <Stack gap="field">
          <TransactionAmountFields
            form={form}
            signable={!split && form.type !== 'transfer'}
            error={errors.amount}
            currencyOptions={currencyOptions}
            onCurrencyChange={(value) => {
              setTouchedCurrency(true);
              update('currency', value);
            }}
            onChange={update}
          />

          <TransactionDetailFields
            form={form}
            errors={errors}
            split={split}
            accountSections={accountSections}
            categorySections={categorySections}
            accountCurrency={accountCurrency}
            counterCurrency={counterCurrency}
            baseCurrency={baseCurrency}
            currencyOptions={currencyOptions}
            suggestedRate={suggestedRate}
            suggestedBaseRate={suggestedBaseRate}
            suggestedCounterRate={suggestedCounterRate}
            tagOptions={tagOptions}
            tagIds={tagIds}
            onTagsChange={onTagsChange}
            onAttach={onAttach}
            attachments={attachments}
            attachmentCount={attachmentCount}
            onChange={update}
            onAccountChange={(value) => {
              update('accountId', value);

              if (touchedCurrency) return;
              const account = accountOptions.find(
                (option) => option.value === value,
              );
              if (account?.hint) update('currency', account.hint);
            }}
            onSplitChange={
              onSubmitSplit
                ? (wanted) => {
                    if (wanted && parts.length < 2) {
                      setParts([
                        ...parts,
                        ...Array.from({ length: 2 - parts.length }, () =>
                          emptyPart(newId(), form.type === 'income'),
                        ),
                      ]);
                    }

                    setSplit(wanted);
                  }
                : undefined
            }
            even={even}
            onEvenChange={changeEven}
            splitBelow={
              split ? (
                <View>
                  <SplitEditor
                    parts={parts}
                    total={signedAmount}
                    currency={form.currency}
                    locale={i18n.language}
                    categorySections={categorySections}
                    accountSections={accountSections}
                    onChange={setParts}
                    even={even}
                    onAdd={() =>
                      setParts([
                        ...parts,
                        emptyPart(newId(), form.type === 'income'),
                      ])
                    }
                  />
                </View>
              ) : null
            }
          />
        </Stack>
      </Section>

      {after}

      {below}

      <Animated.View style={{ height: keyboardHeight }} />
    </Stack>
  );
};
