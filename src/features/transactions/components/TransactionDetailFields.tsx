import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { useToast } from '@/components/overlays/Toast';
import { useTranslation } from 'react-i18next';

import type { Option, OptionSection } from '@/components/choice/OptionList';
import { AmountField } from '@/components/fields/AmountField';
import { PickerField } from '@/components/fields/PickerField';
import { LAYOUT } from '@/config/spacing';
import { cn } from '@/lib/cn';
import { Icon } from '@/components/icons/Icon';
import { Text } from '@/components/ui/Text';
import { Input } from '@/components/ui/Input';
import { GridPickerField } from '@/components/fields/GridPickerField';
import { RateField } from '@/components/fields/RateField';
import { TagField } from '@/components/fields/TagField';
import { ToggleRow } from '@/components/rows/ToggleRow';
import { useTheme } from '@/lib/theme';
import type { TagOption } from '@/hooks/useLedgerOptions';
import { createTag } from '@/lib/db/repositories/tags';
import { requiresCategory, requiresCounterAccount } from '../domain/draft';
import { rateTargets, rateText } from '../domain/rate-fields';
import type { FormState } from './TransactionForm';
import { FoldHeader } from './FoldHeader';
import { Button } from '@/components/ui/Button';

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
  onAttach?: () => void;
  attachments?: React.ReactNode;
  attachmentCount?: number;
  onSplitChange?: (split: boolean) => void;
  even?: boolean;
  onEvenChange?: (even: boolean) => void;
  splitBelow?: React.ReactNode;
  onChange: <K extends keyof FormState>(key: K, value: FormState[K]) => void;
  onAccountChange: (id: string) => void;
}

export const TransactionDetailFields = ({
  form,
  errors,
  split,
  accountSections,
  categorySections,
  accountCurrency,
  counterCurrency,
  baseCurrency,
  currencyOptions,
  suggestedRate,
  suggestedBaseRate,
  suggestedCounterRate,
  tagOptions,
  tagIds = [],
  onTagsChange,
  onAttach,
  attachments,
  attachmentCount = 0,
  onSplitChange,
  even = false,
  onEvenChange,
  splitBelow,
  onChange,
  onAccountChange,
}: Props) => {
  const { t } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  const toast = useToast();
  const [openExtras, setOpenExtras] = useState(
    Boolean(form.note || form.fee || (tagIds?.length ?? 0) > 0),
  );
  const [openRates, setOpenRates] = useState(false);

  const announceRate = (rate: number, to: string) =>
    toast(
      t('transactions.rateApplied', {
        from: form.currency,
        to,
        rate: rateText(rate),
      }),
      'info',
    );

  const counterRate =
    requiresCounterAccount(form.type) &&
    Boolean(counterCurrency) &&
    counterCurrency !== form.currency;

  const targets = rateTargets({
    currency: form.currency,
    accountCurrency,
    baseCurrency,
  });

  return (
    <>
      <View className="overflow-hidden rounded-lg border border-border">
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
              createLabel={t('accounts.new')}
              onCreate={() => router.push('/account/new')}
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
              createLabel={t('accounts.new')}
              onCreate={() => router.push('/account/new')}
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
            createLabel={t('categories.new')}
            onCreate={() => router.push('/category/new')}
          />
        ) : null}

        {split ? splitBelow : null}

        {onSplitChange && requiresCategory(form.type) ? (
          <View className="border-t border-border px-3 py-1">
            <ToggleRow
              label={t('transactions.split')}
              value={split}
              onValueChange={onSplitChange}
            />
          </View>
        ) : null}

        {split && onEvenChange && requiresCategory(form.type) ? (
          <View className="border-t border-border px-3 py-1">
            <ToggleRow
              label={t('transactions.splitEven')}
              value={even}
              onValueChange={onEvenChange}
            />
          </View>
        ) : null}
      </View>

      {targets.account || targets.base || counterRate ? (
        <FoldHeader
          label={t('transactions.rate')}
          open={openRates}
          onToggle={() => setOpenRates((was) => !was)}
        />
      ) : null}

      {openRates ? (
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
        </>
      ) : null}

      <FoldHeader
        label={t('transactions.more')}
        open={openExtras}
        onToggle={() => setOpenExtras((was) => !was)}
      />

      {openExtras ? (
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
              placeholder={t('transactions.currency')}
              searchPlaceholder={t('common.search')}
              options={currencyOptions}
              value={form.feeCurrency || accountCurrency || form.currency}
              onChange={(value) => onChange('feeCurrency', value)}
            />
          </View>
        </View>
      ) : null}

      {openExtras && onAttach ? (
        <Button variant="outline" onPress={onAttach}>
          <Icon name="Paperclip" size={18} color={theme.foreground} />
          <Text variant="label" numberOfLines={1}>
            {attachmentCount > 0
              ? `${t('transactions.addPhoto')} · ${String(attachmentCount)}`
              : t('transactions.addPhoto')}
          </Text>
        </Button>
      ) : null}

      {!openExtras ? null : onTagsChange ? (
        <TagField
          label={t('transactions.tags')}
          placeholder={t('transactions.tags')}
          createLabel={t('tags.new')}
          doneLabel={t('common.done')}
          options={tagOptions}
          selected={tagIds}
          onChange={onTagsChange}
          onCreate={(name) => createTag({ name, color: null, icon: null })}
        />
      ) : null}

      <View style={openExtras ? undefined : { display: 'none' }}>
        <Input
          value={form.note}
          placeholder={t('transactions.note')}
          onChangeText={(value) => onChange('note', value)}
        />
      </View>

      {openExtras ? (
        <ToggleRow
          label={t('transactions.counted')}
          value={form.counted}
          onValueChange={(value) => onChange('counted', value)}
        />
      ) : null}

      {openExtras ? attachments : null}
    </>
  );
};
