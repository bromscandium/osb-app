import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useToast } from '@/components/overlays/Toast';
import { useTranslation } from 'react-i18next';

import type { Option, OptionSection } from '@/components/choice/OptionList';
import { Icon } from '@/components/icons/Icon';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { Field } from '@/components/fields/Field';
import { GridPickerField } from '@/components/fields/GridPickerField';
import { RateField } from '@/components/fields/RateField';
import { PickerField } from '@/components/fields/PickerField';
import { TagField } from '@/components/fields/TagField';
import { ToggleRow } from '@/components/rows/ToggleRow';
import { Input } from '@/components/ui/Input';
import { useTheme } from '@/lib/theme';
import type { TagOption } from '@/hooks/useLedgerOptions';
import { createTag } from '@/lib/db/repositories/tags';
import { requiresCategory, requiresCounterAccount } from '../domain/draft';
import { rateTargets, rateText } from '../domain/rate-fields';
import { formatUnsigned, microsFromRaw } from '@/lib/money';
import type { Suggestion } from '../domain/suggestions';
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
  baseCurrency: string;
  suggestedRate: number;
  suggestedBaseRate: number;
  suggestedCounterRate: number;
  tagOptions: TagOption[];
  tagIds?: readonly string[];
  onTagsChange?: (ids: string[]) => void;
  onAttach?: () => void;
  suggestions?: readonly Suggestion[];
  onSuggestion?: (suggestion: Suggestion) => void;
  onSplitChange?: (split: boolean) => void;
  splitBelow?: React.ReactNode;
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
  baseCurrency,
  suggestedRate,
  suggestedBaseRate,
  suggestedCounterRate,
  tagOptions,
  tagIds = [],
  onTagsChange,
  onAttach,
  suggestions = [],
  onSuggestion,
  onSplitChange,
  splitBelow,
  onChange,
  onAccountChange,
  onCurrencyChange,
  onPayeeBlur,
}: Props) => {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  const toast = useToast();
  const [openExtras, setOpenExtras] = useState(
    Boolean(form.note || (tagIds?.length ?? 0) > 0),
  );

  const announceRate = (rate: number, to: string) =>
    toast(
      t('transactions.rateApplied', {
        from: form.currency,
        to,
        rate: rateText(rate),
      }),
      'info',
    );

  const targets = rateTargets({
    currency: form.currency,
    accountCurrency,
    baseCurrency,
  });

  return (
    <>
      <View className="overflow-hidden rounded-lg border border-border">
        {form.type !== 'transfer' ? (
          <View className="border-b border-border">
            <View className="flex-row items-center gap-3 px-3 py-2">
              <Text variant="caption">{t('transactions.item')}</Text>

              <View className="flex-1">
                <Input
                  value={form.payeeName}
                  placeholder={t('transactions.item')}
                  className="h-11 border-0 bg-transparent px-0 text-right"
                  onChangeText={(value) => onChange('payeeName', value)}
                  onBlur={onPayeeBlur}
                />
              </View>
            </View>

            {suggestions.length > 0 ? (
              <View className="border-t border-border bg-muted">
                {suggestions.map((suggestion) => (
                  <Pressable
                    key={suggestion.name}
                    accessibilityRole="button"
                    onPress={() => onSuggestion?.(suggestion)}
                    className="flex-row items-center justify-between gap-3 px-3 py-3 active:opacity-70"
                  >
                    <Text variant="label" numberOfLines={1} className="flex-1">
                      {suggestion.name}
                    </Text>

                    <Text variant="caption">
                      {formatUnsigned(
                        microsFromRaw(suggestion.amount),
                        suggestion.currency,
                        { locale: i18n.language },
                      )}
                    </Text>
                  </Pressable>
                ))}
              </View>
            ) : null}
          </View>
        ) : null}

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
            createLabel={t('accounts.new')}
            onCreate={() => router.push('/account/new')}
          />
        </View>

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
              createLabel={t('accounts.new')}
              onCreate={() => router.push('/account/new')}
            />
          </View>
        ) : null}

        {requiresCategory(form.type) && !split ? (
          <View className="border-b border-border">
            <GridPickerField
              compact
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
          </View>
        ) : null}

        {onSplitChange && requiresCategory(form.type) ? (
          <ToggleRow
            label={t('transactions.split')}
            value={split}
            onValueChange={onSplitChange}
          />
        ) : null}

        {splitBelow}
      </View>

      <PickerField
        label={t('transactions.currency')}
        placeholder={t('transactions.currency')}
        searchPlaceholder={t('common.search')}
        options={currencyOptions}
        value={form.currency}
        onChange={(value) => {
          onCurrencyChange(value);
          toast(t('transactions.currencyChanged', { currency: value }), 'info');
        }}
      />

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
          onFetch={() => {
            const sent = Number(form.amount.replace(',', '.')) || 0;

            onChange('received', rateText(sent * suggestedCounterRate));
            announceRate(suggestedCounterRate, counterCurrency);
          }}
        />
      ) : null}

      <Pressable
        accessibilityRole="button"
        onPress={() => setOpenExtras((was) => !was)}
        className="flex-row items-center gap-2 py-1 active:opacity-70"
      >
        <Icon
          name={openExtras ? 'ChevronUp' : 'ChevronDown'}
          size={16}
          color={theme.mutedForeground}
        />
        <Text variant="caption">{t('transactions.more')}</Text>
      </Pressable>

      {!openExtras ? null : onTagsChange ? (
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

      <View
        className="flex-row items-end gap-2"
        style={openExtras ? undefined : { display: 'none' }}
      >
        <View className="flex-1">
          <Field
            label={t('transactions.note')}
            value={form.note}
            onChangeText={(value) => onChange('note', value)}
          />
        </View>

        {onAttach ? (
          <Button
            variant="outline"
            size="icon"
            accessibilityLabel={t('transactions.addPhoto')}
            onPress={onAttach}
          >
            <Icon name="Paperclip" size={18} color={theme.foreground} />
          </Button>
        ) : null}
      </View>
    </>
  );
};
