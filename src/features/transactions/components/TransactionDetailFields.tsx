import { View } from 'react-native';
import { useToast } from '@/components/overlays/Toast';
import { useTranslation } from 'react-i18next';

import type { Option, OptionSection } from '@/components/choice/OptionList';
import { AmountField } from '@/components/fields/AmountField';
import { PickerField } from '@/components/fields/PickerField';
import { LAYOUT } from '@/config/spacing';
import { cn } from '@/lib/cn';
import { Input } from '@/components/ui/Input';
import { GridPickerField } from '@/components/fields/GridPickerField';
import { RateField } from '@/components/fields/RateField';
import { TagField } from '@/components/fields/TagField';
import { ToggleRow } from '@/components/rows/ToggleRow';
import type { TagOption } from '@/hooks/useLedgerOptions';
import { createTag } from '@/lib/db/repositories/tags';
import { requiresCategory, requiresCounterAccount } from '../domain/draft';
import { rateTargets, rateText, type RateTargets } from '../domain/rate-fields';
import { counterRateCurrency, sentAmount } from '../domain/detail-fields';
import type { FormState } from './TransactionForm';

interface Props {
  form: FormState;
  errors: Record<string, string>;
  split: boolean;
  accountSections: OptionSection<string>[];
  categorySections: OptionSection<string>[];
  accountCurrency: string | null;
  counterCurrency: string | null;
  baseCurrency: string;
  currencyOptions: Option<string>[];
  suggestedRate: number;
  suggestedBaseRate: number;
  suggestedCounterRate: number;
  tagOptions: TagOption[];
  tagIds?: readonly string[];
  onTagsChange?: (ids: string[]) => void;
  onSplitChange?: (split: boolean) => void;
  even?: boolean;
  onEvenChange?: (even: boolean) => void;
  splitBelow?: React.ReactNode;
  onChange: <K extends keyof FormState>(key: K, value: FormState[K]) => void;
  onAccountChange: (id: string) => void;
}

type Change = Props['onChange'];

const AccountPickers = ({
  form,
  errors,
  split,
  accountSections,
  categorySections,
  onChange,
  onAccountChange,
}: Pick<
  Props,
  | 'form'
  | 'errors'
  | 'split'
  | 'accountSections'
  | 'categorySections'
  | 'onChange'
  | 'onAccountChange'
>) => {
  const { t } = useTranslation();

  return (
    <>
      {split ? null : (
        <View className="border-b border-border">
          <GridPickerField
            compact
            label={t('transactions.account')}
            placeholder={t('transactions.selectAccount')}
            searchPlaceholder={t('common.search')}
            sections={accountSections}
            value={form.accountId}
            onChange={onAccountChange}
            error={errors.accountId}
            fallbackIcon="Wallet"
          />
        </View>
      )}

      {requiresCounterAccount(form.type) ? (
        <View className="border-b border-border">
          <GridPickerField
            compact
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
          />
        </View>
      ) : null}

      {requiresCategory(form.type) && !split ? (
        <GridPickerField
          compact
          label={t('transactions.category')}
          placeholder={t('transactions.selectCategory')}
          searchPlaceholder={t('common.search')}
          sections={categorySections}
          value={form.categoryId}
          onChange={(value) => onChange('categoryId', value)}
          error={errors.categoryId}
          fallbackIcon="Shapes"
        />
      ) : null}
    </>
  );
};

const SplitToggles = ({
  form,
  split,
  onSplitChange,
  even = false,
  onEvenChange,
  splitBelow,
}: Pick<
  Props,
  'form' | 'split' | 'onSplitChange' | 'even' | 'onEvenChange' | 'splitBelow'
>) => {
  const { t } = useTranslation();
  const categorised = requiresCategory(form.type);

  return (
    <>
      {split ? splitBelow : null}

      {onSplitChange && categorised ? (
        <View className="border-t border-border px-3 py-1">
          <ToggleRow
            label={t('transactions.split')}
            value={split}
            onValueChange={onSplitChange}
          />
        </View>
      ) : null}

      {split && onEvenChange && categorised ? (
        <View className="border-t border-border px-3 py-1">
          <ToggleRow
            label={t('transactions.splitEven')}
            value={even}
            onValueChange={onEvenChange}
          />
        </View>
      ) : null}
    </>
  );
};

interface RateProps {
  form: FormState;
  targets: RateTargets;
  counterCurrency: string | null;
  suggestedRate: number;
  suggestedBaseRate: number;
  suggestedCounterRate: number;
  onChange: Change;
}

const OpenRates = ({
  form,
  targets,
  counterCurrency,
  suggestedRate,
  suggestedBaseRate,
  suggestedCounterRate,
  onChange,
}: RateProps) => {
  const { t } = useTranslation();
  const toast = useToast();

  const announceRate = (rate: number, to: string) =>
    toast(
      t('transactions.rateApplied', {
        from: form.currency,
        to,
        rate: rateText(rate),
      }),
      'info',
    );

  return (
    <>
      {targets.account ? (
        <RateField
          label={t('transactions.rate')}
          from={form.currency}
          to={targets.account}
          hintFor={(from, to) => t('transactions.rateHint', { from, to })}
          swapLabel={t('transactions.swapRate')}
          value={form.rate}
          placeholder={rateText(suggestedRate)}
          fetchLabel={t('rates.refresh')}
          onChange={(value) => onChange('rate', value)}
          onFetch={() => {
            onChange('rate', rateText(suggestedRate));
            announceRate(suggestedRate, targets.account ?? form.currency);
          }}
        />
      ) : null}

      {targets.base ? (
        <RateField
          label={t('transactions.baseRate')}
          from={form.currency}
          to={targets.base}
          hintFor={(from, to) => t('transactions.rateHint', { from, to })}
          swapLabel={t('transactions.swapRate')}
          value={form.baseRate}
          placeholder={rateText(suggestedBaseRate)}
          fetchLabel={t('rates.refresh')}
          onChange={(value) => onChange('baseRate', value)}
          onFetch={() => {
            onChange('baseRate', rateText(suggestedBaseRate));
            announceRate(suggestedBaseRate, targets.base ?? form.currency);
          }}
        />
      ) : null}

      {counterCurrency ? (
        <RateField
          label={t('transactions.received')}
          hint={t('transactions.receivedHint')}
          value={form.received}
          placeholder={counterCurrency}
          fetchLabel={t('rates.refresh')}
          onChange={(value) => onChange('received', value)}
          onFetch={() => {
            onChange(
              'received',
              rateText(sentAmount(form.amount) * suggestedCounterRate),
            );
            announceRate(suggestedCounterRate, counterCurrency);
          }}
        />
      ) : null}
    </>
  );
};

const RateFold = ({
  foreign,
  fee,
  ...props
}: RateProps & { foreign: boolean; fee: React.ReactNode }) => (
  <View className="gap-3 border-y border-border py-3">
    {fee}
    {foreign ? <OpenRates {...props} /> : null}
  </View>
);

const FeeRow = ({
  form,
  accountCurrency,
  currencyOptions,
  onChange,
}: Pick<
  Props,
  'form' | 'accountCurrency' | 'currencyOptions' | 'onChange'
>) => {
  const { t } = useTranslation();

  return (
    <View className={cn('flex-row items-end', LAYOUT.inlineGap)}>
      <View className="flex-1">
        <AmountField
          label={t('transactions.fee')}
          value={form.fee}
          doneLabel={t('common.done')}
          clearLabel={t('common.clear')}
          onChange={(value) => onChange('fee', value)}
        />
      </View>

      <View className="w-28">
        <PickerField
          label={t('transactions.currency')}
          quiet
          placeholder={t('transactions.currency')}
          searchPlaceholder={t('common.search')}
          options={currencyOptions}
          value={form.feeCurrency || accountCurrency || form.currency}
          onChange={(value) => onChange('feeCurrency', value)}
        />
      </View>
    </View>
  );
};

export const TransactionDetailFields = (props: Props) => {
  const { t } = useTranslation();
  const { form, accountCurrency, counterCurrency, baseCurrency } = props;

  const targets = rateTargets({
    currency: form.currency,
    accountCurrency,
    baseCurrency,
  });

  return (
    <>
      <View className="overflow-hidden rounded-lg border border-border">
        <AccountPickers {...props} />
        <SplitToggles {...props} />
      </View>

      <RateFold
        foreign={form.currency !== baseCurrency}
        fee={
          <FeeRow
            form={form}
            accountCurrency={accountCurrency}
            currencyOptions={props.currencyOptions}
            onChange={props.onChange}
          />
        }
        form={form}
        targets={targets}
        counterCurrency={counterRateCurrency(
          form.type,
          counterCurrency,
          form.currency,
        )}
        suggestedRate={props.suggestedRate}
        suggestedBaseRate={props.suggestedBaseRate}
        suggestedCounterRate={props.suggestedCounterRate}
        onChange={props.onChange}
      />

      {props.onTagsChange ? (
        <TagField
          label={t('transactions.tags')}
          placeholder={t('transactions.tags')}
          createLabel={t('tags.new')}
          options={props.tagOptions}
          selected={props.tagIds ?? []}
          onChange={props.onTagsChange}
          onCreate={(name) => createTag({ name, color: null, icon: null })}
        />
      ) : null}

      <Input
        value={form.note}
        placeholder={t('transactions.note')}
        onChangeText={(value) => props.onChange('note', value)}
      />
    </>
  );
};
