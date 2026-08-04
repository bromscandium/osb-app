import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useMemo, useState } from 'react';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { CustomAmountField } from '@/components/customs/CustomAmountField';
import { CustomCalendarField } from '@/components/customs/CustomCalendarField';
import { CustomField } from '@/components/customs/CustomField';
import { CustomTagField } from '@/components/customs/CustomTagField';
import { CustomTimeField } from '@/components/customs/CustomTimeField';
import { CustomPickerField } from '@/components/customs/CustomPickerField';
import { CustomToggleRow } from '@/components/customs/CustomToggleRow';
import { SplitEditor } from './SplitEditor';
import { emptyPart, isBalanced, usableParts, type SplitPart } from './split';
import { newId } from '@/lib/id';
import { cn } from '@/lib/utils';
import { LAYOUT } from '@/lib/spacing';
import { toMicros, parseAmountInput } from '@/lib/money';
import { categoryLabel } from '@/features/categories/system';
import { payeeListQuery } from '@/features/payees/queries';
import { createTag, tagListQuery } from '@/features/tags/queries';
import { parentChoices } from '@/features/categories/tree';
import { CustomSegmented } from '@/components/customs/CustomSegmented';
import { CustomSection } from '@/components/customs/CustomSection';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { accountListQuery } from '@/features/accounts/queries';
import { currencyName } from '@/features/data/currency-names';
import { currencies, db } from '@/lib/db';
import { categoryListQuery } from '@/features/categories/queries';
import {
  draftSchema,
  requiresCategory,
  requiresCounterAccount,
  toTransactionValues,
  type TransactionDraft,
} from './draft';
import { transactionTypes, type TransactionType } from '@/lib/db';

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
  onSubmitSplit,
  tagIds = [],
  onTagsChange,
}: Props) => {
  const { t, i18n } = useTranslation();

  const [split, setSplit] = useState(false);
  const [parts, setParts] = useState<SplitPart[]>(() => [emptyPart(newId())]);
  const router = useRouter();
  const [form, setForm] = useState<FormState>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touchedCurrency, setTouchedCurrency] = useState(false);

  const parsedAmount = toMicros(
    Math.abs(Number(form.amount.replace(',', '.'))) || 0,
  );

  const { data: accountRows } = useLiveQuery(accountListQuery);
  const { data: categoryRows } = useLiveQuery(categoryListQuery);
  const { data: currencyRows } = useLiveQuery(db.select().from(currencies));
  const { data: tagRows } = useLiveQuery(tagListQuery);
  const { data: payeeRows } = useLiveQuery(payeeListQuery);

  const tagOptions = useMemo(
    () =>
      (tagRows ?? []).map((tag) => ({
        id: tag.id,
        name: tag.name,
        color: tag.color,
      })),
    [tagRows],
  );

  const accountOptions = useMemo(
    () =>
      (accountRows ?? [])
        .filter((account) => !account.archived)
        .map((account) => ({
          value: account.id,
          label: account.name,
          hint: account.currency,
        })),
    [accountRows],
  );

  const categoryOptions = useMemo(
    () =>
      parentChoices(
        categoryRows ?? [],
        form.type === 'income' ? 'income' : 'expense',
      ).map((choice) => ({
        value: choice.id,
        label: `${'\u2007'.repeat((choice.depth - 1) * 2)}${categoryLabel(choice.id, choice.name, t)}`,
      })),
    [categoryRows, form.type, t],
  );

  const currencyOptions = useMemo(
    () =>
      [...(currencyRows ?? [])]
        .sort((a, b) => a.code.localeCompare(b.code))
        .map((currency) => ({
          value: currency.code,
          label: currency.code,
          hint:
            currencyName(currency.code, i18n.language) ??
            (currency.name === currency.code ? undefined : currency.name),
        })),
    [currencyRows, i18n.language],
  );

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: '' }));
  };

  const applyPayeeDefault = (name: string) => {
    if (form.categoryId) return;

    const match = (payeeRows ?? []).find(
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

  return (
    <View className="gap-4">
      <CustomSegmented
        value={form.type}
        onChange={(value) => update('type', value)}
        options={EDITABLE_TYPES.map((type) => ({
          value: type,
          label: t(`transactions.type.${type}`),
        }))}
      />

      <CustomSection>
        <View className="gap-3">
          <CustomAmountField
            label={t('transactions.amount')}
            value={form.amount}
            currency={form.currency}
            doneLabel={t('common.done')}
            error={errors.amount}
            onChange={(value) => update('amount', value)}
          />

          <View className={cn('flex-row', LAYOUT.inlineGap)}>
            <View className="flex-1">
              <CustomCalendarField
                label={t('transactions.date')}
                value={form.occurredAt}
                locale={i18n.language}
                todayLabel={t('common.today')}
                closeLabel={t('common.close')}
                onChange={(value) => update('occurredAt', value)}
              />
            </View>

            <View className="flex-1">
              <CustomTimeField
                label={t('transactions.time')}
                value={form.occurredAt}
                locale={i18n.language}
                nowLabel={t('common.now')}
                closeLabel={t('common.close')}
                onChange={(value) => update('occurredAt', value)}
              />
            </View>
          </View>

          <CustomPickerField
            label={t('transactions.account')}
            placeholder={t('transactions.selectAccount')}
            options={accountOptions}
            value={form.accountId}
            onChange={(value) => {
              update('accountId', value);

              if (touchedCurrency) return;
              const account = (accountRows ?? []).find((a) => a.id === value);
              if (account) update('currency', account.currency);
            }}
            error={errors.accountId}
            createLabel={t('accounts.new')}
            onCreate={() => router.push('/account/new')}
          />

          <CustomPickerField
            label={t('transactions.currency')}
            placeholder={t('transactions.currency')}
            searchPlaceholder={t('common.search')}
            options={currencyOptions}
            value={form.currency}
            onChange={(value) => {
              setTouchedCurrency(true);
              update('currency', value);
            }}
          />

          {requiresCounterAccount(form.type) ? (
            <CustomPickerField
              label={t('transactions.counterAccount')}
              placeholder={t('transactions.selectAccount')}
              options={accountOptions.filter(
                (option) => option.value !== form.accountId,
              )}
              value={form.counterAccountId}
              onChange={(value) => update('counterAccountId', value)}
              error={errors.counterAccountId}
              createLabel={t('accounts.new')}
              onCreate={() => router.push('/account/new')}
            />
          ) : null}

          {requiresCategory(form.type) && !split ? (
            <CustomPickerField
              label={t('transactions.category')}
              placeholder={t('transactions.selectCategory')}
              searchPlaceholder={t('common.search')}
              options={categoryOptions}
              value={form.categoryId}
              onChange={(value) => update('categoryId', value)}
              createLabel={t('categories.new')}
              onCreate={() => router.push('/category/new')}
            />
          ) : null}

          {form.type !== 'transfer' ? (
            <CustomField
              label={t('transactions.payee')}
              value={form.payeeName}
              onChangeText={(value) => update('payeeName', value)}
              onBlur={() => applyPayeeDefault(form.payeeName)}
            />
          ) : null}

          {onTagsChange ? (
            <CustomTagField
              label={t('transactions.tags')}
              placeholder={t('transactions.tagsPlaceholder')}
              createLabel={t('tags.new')}
              doneLabel={t('common.done')}
              options={tagOptions}
              selected={tagIds}
              onChange={onTagsChange}
              onCreate={(name) => createTag({ name, color: null, icon: null })}
            />
          ) : null}

          <CustomField
            label={t('transactions.note')}
            value={form.note}
            onChangeText={(value) => update('note', value)}
          />
        </View>
      </CustomSection>

      {onSubmitSplit && requiresCategory(form.type) ? (
        <CustomSection
          title={t('transactions.split')}
          hint={t('transactions.splitHint')}
        >
          <CustomToggleRow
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
        </CustomSection>
      ) : null}

      <View className="gap-2">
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
      </View>
    </View>
  );
};
