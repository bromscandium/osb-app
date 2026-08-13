import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import type { Option, OptionSection } from '@/components/choice/OptionList';
import { Field } from '@/components/fields/Field';
import { GridPickerField } from '@/components/fields/GridPickerField';
import { RateField } from '@/components/fields/RateField';
import { PickerField } from '@/components/fields/PickerField';
import { TagField } from '@/components/fields/TagField';
import type { TagOption } from '@/hooks/useLedgerOptions';
import { createTag } from '@/lib/db/repositories/tags';
import { requiresCategory, requiresCounterAccount } from '../domain/draft';
import type { FormState } from './TransactionForm';

interface Props {
  form: FormState;
  errors: Record<string, string>;
  split: boolean;
  accountSections: OptionSection<string>[];
  categorySections: OptionSection<string>[];
  currencyOptions: Option<string>[];
  accountCurrency: string | null;
  counterCurrency: string | null;
  suggestedRate: number;
  tagOptions: TagOption[];
  tagIds?: readonly string[];
  onTagsChange?: (ids: string[]) => void;
  onChange: <K extends keyof FormState>(key: K, value: FormState[K]) => void;
  onAccountChange: (id: string) => void;
  onCurrencyChange: (code: string) => void;
  onPayeeBlur: () => void;
}

export const TransactionDetailFields = ({
  form,
  errors,
  split,
  accountSections,
  categorySections,
  currencyOptions,
  accountCurrency,
  counterCurrency,
  suggestedRate,
  tagOptions,
  tagIds = [],
  onTagsChange,
  onChange,
  onAccountChange,
  onCurrencyChange,
  onPayeeBlur,
}: Props) => {
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <>
      <GridPickerField
        label={t('transactions.account')}
        placeholder={t('transactions.selectAccount')}
        searchPlaceholder={t('common.search')}
        sections={accountSections}
        value={form.accountId}
        onChange={onAccountChange}
        error={errors.accountId}
        fallbackIcon="Wallet"
        createLabel={t('accounts.new')}
        onCreate={() => router.push('/account/new')}
      />

      <PickerField
        label={t('transactions.currency')}
        placeholder={t('transactions.currency')}
        searchPlaceholder={t('common.search')}
        options={currencyOptions}
        value={form.currency}
        onChange={onCurrencyChange}
      />

      {accountCurrency && accountCurrency !== form.currency ? (
        <RateField
          label={t('transactions.rate')}
          hint={t('transactions.rateHint', {
            from: form.currency,
            to: accountCurrency,
          })}
          value={form.rate}
          placeholder={String(suggestedRate)}
          fetchLabel={t('rates.refresh')}
          onChange={(value) => onChange('rate', value)}
          onFetch={() => onChange('rate', String(suggestedRate))}
        />
      ) : null}

      {requiresCounterAccount(form.type) &&
      counterCurrency &&
      counterCurrency !== form.currency ? (
        <RateField
          label={t('transactions.received')}
          hint={t('transactions.receivedHint')}
          value={form.received}
          placeholder={counterCurrency}
          fetchLabel={t('rates.refresh')}
          onChange={(value) => onChange('received', value)}
          onFetch={() =>
            onChange(
              'received',
              String(
                (Number(form.amount.replace(',', '.')) || 0) * suggestedRate,
              ),
            )
          }
        />
      ) : null}

      {requiresCounterAccount(form.type) ? (
        <GridPickerField
          label={t('transactions.counterAccount')}
          placeholder={t('transactions.selectAccount')}
          searchPlaceholder={t('common.search')}
          sections={accountSections.map((section) => ({
            ...section,
            data: section.data.filter(
              (option) => option.value !== form.accountId,
            ),
          }))}
          value={form.counterAccountId}
          onChange={(value) => onChange('counterAccountId', value)}
          error={errors.counterAccountId}
          fallbackIcon="Wallet"
          createLabel={t('accounts.new')}
          onCreate={() => router.push('/account/new')}
        />
      ) : null}

      {requiresCategory(form.type) && !split ? (
        <GridPickerField
          label={t('transactions.category')}
          placeholder={t('transactions.selectCategory')}
          searchPlaceholder={t('common.search')}
          sections={categorySections}
          value={form.categoryId}
          onChange={(value) => onChange('categoryId', value)}
          fallbackIcon="Shapes"
          createLabel={t('categories.new')}
          onCreate={() => router.push('/category/new')}
        />
      ) : null}

      {form.type !== 'transfer' ? (
        <Field
          label={t('transactions.payee')}
          value={form.payeeName}
          onChangeText={(value) => onChange('payeeName', value)}
          onBlur={onPayeeBlur}
        />
      ) : null}

      {onTagsChange ? (
        <TagField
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

      <Field
        label={t('transactions.note')}
        value={form.note}
        onChangeText={(value) => onChange('note', value)}
      />
    </>
  );
};
