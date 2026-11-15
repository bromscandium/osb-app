import { useEffect, useMemo, useRef, useState } from 'react';

import { useLedgerOptions } from '@/hooks/useLedgerOptions';
import {
  TransactionAmountFields,
  TransactionDateFields,
} from './TransactionAmountFields';
import { TransactionDetailFields } from './TransactionDetailFields';
import { allItemsIn, asItems, itemsIn } from '../domain/items';
import { TransactionItemField } from './TransactionItemField';
import { useTranslation } from 'react-i18next';
import { Animated, View } from 'react-native';

import { useKeyboardLift } from '@/hooks/useKeyboardLift';

import { Stack } from '@/components/layout/Stack';

import { SplitEditor } from './SplitEditor';
import { emptyPart, leftoverOf, type SplitPart } from '../domain/split';
import { newId } from '@/lib/id';
import { fromMicros, microsFromRaw } from '@/lib/money';
import { tagIdsForTransaction } from '@/lib/db/repositories/tags';
import { itemHistoryQuery } from '@/lib/db/repositories/transactions';
import { useLiveData } from '@/hooks/useLiveData';
import { useDebounced } from '@/hooks/useDebounced';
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
import { defaultNegative, type toTransactionValues } from '../domain/draft';
import type { FormState } from '../domain/form-state';
import { checkSubmission } from '../domain/submit-check';
import {
  formDirty,
  formSignedAmount,
  withAppended,
  withFilled,
} from '../domain/form-fills';
import { transactionTypes, type TransactionType } from '@/lib/db';
import type { TransactionStatus } from '@/lib/db/schema/transactions';
import type { EntryReply } from '@/features/ai/domain/entry';
import type { ReceiptItem } from '@/features/ai/domain/receipt';
import { rateBetween } from '@/features/rates/domain/api';
import { asOneChange } from '@/lib/db/changes';
import { Saving } from '@/components/feedback/Saving';
import { useRatesStore } from '@/store/rates';
import { useFormattingStore } from '@/store/formatting';

export type { FormState };

interface Props {
  initial: FormState;
  onSubmit: (
    values: ReturnType<typeof toTransactionValues>,
    itemsLine: string | null,
    status: TransactionStatus,
  ) => Promise<void>;
  tagIds?: readonly string[];
  onTagsChange?: (ids: string[]) => void;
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

const KIND_OF = {
  expense: 'expense',
  income: 'income',
  transfer: 'expense',
  opening: 'expense',
  correction: 'expense',
} as const satisfies Record<TransactionType, 'income' | 'expense'>;

const EDITABLE_TYPES = transactionTypes.filter(
  (type) => !HIDDEN_TYPES.includes(type),
);

const isEditableType = (
  type: string,
): type is (typeof EDITABLE_TYPES)[number] =>
  (EDITABLE_TYPES as readonly string[]).includes(type);

const NO_PAST: readonly PastTransaction[] = [];

const settled = ({
  tagIds = [],
  past = NO_PAST,
  startsFromLast = false,
  initialSplit = false,
  ...rest
}: Props) => ({
  ...rest,
  tagIds,
  past,
  startsFromLast,
  initialSplit,
});

const hintOf = (
  options: readonly { value: string; hint?: string | null }[],
  value: string | null,
): string | null =>
  options.find((option) => option.value === value)?.hint ?? null;

const useSuggestedRates = (
  form: FormState,
  accountCurrency: string | null,
  counterCurrency: string | null,
  baseCurrency: string,
) => {
  const table = useRatesStore((state) => state.table);

  return {
    suggestedRate: rateBetween(
      form.currency,
      accountCurrency ?? form.currency,
      table,
    ),
    suggestedBaseRate: rateBetween(form.currency, baseCurrency, table),
    suggestedCounterRate: rateBetween(
      form.currency,
      counterCurrency ?? form.currency,
      table,
    ),
  };
};

const useSuggestions = (enabled: boolean, typed: string) => {
  const line = useDebounced(typed, 250);
  const typing = enabled && line.trim().length > 0;
  const { data: history } = useLiveData(
    () => itemHistoryQuery(),
    ['transactions', 'transaction_items'],
    [],
    { enabled: typing },
  );

  return useMemo(
    () => (typing && history ? suggestionsFor(line, history) : []),
    [typing, line, history],
  );
};

export const TransactionForm = (props: Props) => {
  const {
    initial,
    onSubmit,
    below,
    after,
    onSubmitSplit,
    onSaved,
    tagIds,
    onTagsChange,
    past,
    startsFromLast,
    initialSplit,
    initialParts,
    bindSubmit,
    onDirtyChange,
    bindFill,
    bindAppend,
  } = settled(props);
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

  const changeParts = (next: SplitPart[]) => {
    setParts(next);
    if (next.length > 1) return;

    setSplit(false);
    setForm((held) => leftoverOf(held, next[0]));
  };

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

  const signedAmount = formSignedAmount(form);

  const {
    accountOptions,
    accountSections,
    categorySections,
    currencyOptions,
    tagOptions,
    items,
  } = useLedgerOptions({
    kind: KIND_OF[form.type],
  });

  const accountCurrency = hintOf(accountOptions, form.accountId);
  const counterCurrency = hintOf(accountOptions, form.counterAccountId);
  const baseCurrency = useFormattingStore((state) => state.baseCurrency);
  const { suggestedRate, suggestedBaseRate, suggestedCounterRate } =
    useSuggestedRates(form, accountCurrency, counterCurrency, baseCurrency);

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

  const suggestions = useSuggestions(prefs.suggestItems, form.itemsLine);

  const takeSuggestionLinks = (suggestion: Suggestion) => {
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

  const takeSuggestion = (suggestion: Suggestion) => {
    if (isEditableType(suggestion.type) && suggestion.type !== form.type) {
      update('type', suggestion.type);
    }

    update('negative', suggestion.negative);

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

    takeSuggestionLinks(suggestion);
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

    const splitting = split && Boolean(onSubmitSplit);
    const outcome = checkSubmission({
      form,
      splitting,
      parts,
      signedAmount,
      accountCurrency,
    });

    if (!outcome.ok) {
      setErrors({ [outcome.field]: t(outcome.key) });
      return;
    }

    const status = asStatus ?? form.status;
    const send =
      splitting && onSubmitSplit
        ? () =>
            onSubmitSplit(
              outcome.values,
              outcome.itemsLine,
              outcome.chosen,
              status,
            )
        : () => onSubmit(outcome.values, outcome.itemsLine, status);

    setSaving(true);

    try {
      await asOneChange(send);
    } finally {
      setSaving(false);
    }

    onSaved?.();
  };

  const dirty = formDirty({ form, split, parts }, pristine);

  useEffect(() => {
    onDirtyChange?.(dirty);
  }, [dirty, onDirtyChange]);

  bindSubmit?.(submit);

  bindAppend?.((items) => {
    if (items.length === 0) return;

    setForm((current) => withAppended(current, items));

    setScanned((at) => {
      const held = allItemsIn(form.itemsLine).length;

      return [...at, ...items.map((_, index) => held + index)];
    });
  });

  bindFill?.((draft) => setForm((current) => withFilled(current, draft)));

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
                    onChange={changeParts}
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
          <TransactionDateFields form={form} onChange={update} />
        </Stack>
      </Section>

      {after}

      {below}

      <Animated.View style={{ height: keyboardHeight }} />
    </Stack>
  );
};
