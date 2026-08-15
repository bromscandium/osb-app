import { useState } from 'react';

import { useLedgerOptions } from '@/hooks/useLedgerOptions';
import { TransactionAmountFields } from './TransactionAmountFields';
import { TransactionDetailFields } from './TransactionDetailFields';
import { useTranslation } from 'react-i18next';
import { Stack } from '@/components/layout/Stack';

import { ToggleRow } from '@/components/rows/ToggleRow';
import { SplitEditor } from './SplitEditor';
import {
  emptyPart,
  isBalanced,
  usableParts,
  type SplitPart,
} from '../domain/split';
import { newId } from '@/lib/id';
import { toMicros, parseAmountInput } from '@/lib/money';

import { Segmented } from '@/components/choice/Segmented';
import { Section } from '@/components/rows/Section';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import {
  draftSchema,
  requiresCategory,
  parsedRate,
  toTransactionValues,
  type TransactionDraft,
} from '../domain/draft';
import { transactionTypes, type TransactionType } from '@/lib/db';
import { rateBetween } from '@/features/rates/domain/api';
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
  payeeName: string;
  note: string;
  rate: string;
  baseRate: string;
  received: string;
}

interface Props {
  initial: FormState;
  submitLabel: string;
  onSubmit: (
    values: ReturnType<typeof toTransactionValues>,
    payeeName: string | null,
  ) => Promise<void>;
  onDelete?: () => Promise<void>;
  tagIds?: readonly string[];
  onTagsChange?: (ids: string[]) => void;
  onAttach?: () => void;
  hideActions?: boolean;
  bindSubmit?: (submit: () => Promise<void>) => void;
  below?: React.ReactNode;
  onSubmitSplit?: (
    values: ReturnType<typeof toTransactionValues>,
    payeeName: string | null,
    parts: readonly SplitPart[],
  ) => Promise<void>;
}

const EDITABLE_TYPES = transactionTypes.filter((type) => type !== 'opening');

const ISSUE_KEYS = {
  transferNeedsCounterAccount:
    'transactions.errors.transferNeedsCounterAccount',
  transferNeedsTwoAccounts: 'transactions.errors.transferNeedsTwoAccounts',
} as const;

export const TransactionForm = ({
  initial,
  submitLabel,
  onSubmit,
  onDelete,
  below,
  onSubmitSplit,
  tagIds = [],
  onTagsChange,
  onAttach,
  hideActions = false,
  bindSubmit,
}: Props) => {
  const { t, i18n } = useTranslation();

  const [split, setSplit] = useState(false);
  const [parts, setParts] = useState<SplitPart[]>(() => [emptyPart(newId())]);
  const [form, setForm] = useState<FormState>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touchedCurrency, setTouchedCurrency] = useState(false);

  const parsedAmount = toMicros(
    Math.abs(Number(form.amount.replace(',', '.'))) || 0,
  );

  const {
    accountOptions,
    accountSections,
    categoryOptions,
    categorySections,
    currencyOptions,
    tagOptions,
    payees,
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

    const match = payees.find(
      (payee) => payee.name.toLowerCase() === name.trim().toLowerCase(),
    );

    if (match?.defaultCategoryId) update('categoryId', match.defaultCategoryId);
  };

  const submit = async () => {
    const amount = parseAmountInput(form.amount);

    if (amount === null || amount <= 0) {
      setErrors({ amount: t('transactions.errors.amount') });
      return;
    }

    if (!form.accountId) {
      setErrors({ accountId: t('transactions.errors.account') });
      return;
    }

    const draft: TransactionDraft = {
      type: form.type,
      amount,
      currency: form.currency,
      occurredAt: form.occurredAt,
      accountId: form.accountId,
      counterAccountId: form.counterAccountId,
      categoryId: form.categoryId,
      payeeName: form.payeeName || null,
      note: form.note || null,
      rate: parsedRate(form.rate),
      baseRate: parsedRate(form.baseRate),
      received: parsedRate(form.received),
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

    const values = toTransactionValues(parsed.data);

    if (split && onSubmitSplit) {
      const chosen = usableParts(parts);

      if (chosen.length === 0 || !isBalanced(parsedAmount, chosen)) {
        setErrors({ amount: t('transactions.errors.split') });
        return;
      }

      await onSubmitSplit(values, form.payeeName || null, chosen);
      return;
    }

    await onSubmit(values, form.payeeName || null);
  };

  bindSubmit?.(submit);

  return (
    <Stack>
      <Segmented
        value={form.type}
        onChange={(value) => update('type', value)}
        options={EDITABLE_TYPES.map((type) => ({
          value: type,
          label: t(`transactions.type.${type}`),
        }))}
      />

      <Section>
        <Stack gap="field">
          <TransactionAmountFields
            form={form}
            error={errors.amount}
            onChange={update}
          />

          <TransactionDetailFields
            form={form}
            errors={errors}
            split={split}
            accountSections={accountSections}
            categorySections={categorySections}
            currencyOptions={currencyOptions}
            accountCurrency={accountCurrency}
            counterCurrency={counterCurrency}
            baseCurrency={baseCurrency}
            suggestedRate={suggestedRate}
            suggestedBaseRate={suggestedBaseRate}
            suggestedCounterRate={suggestedCounterRate}
            tagOptions={tagOptions}
            tagIds={tagIds}
            onTagsChange={onTagsChange}
            onAttach={onAttach}
            onChange={update}
            onAccountChange={(value) => {
              update('accountId', value);

              if (touchedCurrency) return;
              const account = accountOptions.find(
                (option) => option.value === value,
              );
              if (account?.hint) update('currency', account.hint);
            }}
            onCurrencyChange={(value) => {
              setTouchedCurrency(true);
              update('currency', value);
            }}
            onPayeeBlur={() => applyPayeeDefault(form.payeeName)}
          />
        </Stack>
      </Section>

      {onSubmitSplit && requiresCategory(form.type) ? (
        <Section
          title={t('transactions.split')}
          hint={t('transactions.splitHint')}
        >
          <ToggleRow
            label={t('transactions.splitEnable')}
            value={split}
            onValueChange={setSplit}
          />

          {split ? (
            <SplitEditor
              parts={parts}
              total={parsedAmount}
              currency={form.currency}
              locale={i18n.language}
              categoryOptions={categoryOptions}
              onChange={setParts}
              onAdd={() => setParts([...parts, emptyPart(newId())])}
            />
          ) : null}
        </Section>
      ) : null}

      {below ? <Section>{below}</Section> : null}

      {hideActions ? null : (
        <Stack gap="inline">
          <Button label={submitLabel} onPress={() => void submit()} />
          {onDelete ? (
            <Button
              variant="destructive"
              label={t('common.delete')}
              onPress={() => void onDelete()}
            />
          ) : (
            <Text variant="caption" className="w-full text-center">
              {t('transactions.formHint')}
            </Text>
          )}
        </Stack>
      )}
    </Stack>
  );
};
