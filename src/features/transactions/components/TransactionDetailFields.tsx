import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useToast } from '@/components/overlays/Toast';
import { useTranslation } from 'react-i18next';

import type { OptionSection } from '@/components/choice/OptionList';
import { Icon } from '@/components/icons/Icon';
import { Text } from '@/components/ui/Text';
import { Stack } from '@/components/layout/Stack';
import { Segmented } from '@/components/choice/Segmented';
import { STATUS_MARKS } from '../domain/status';
import { Field } from '@/components/fields/Field';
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

interface Props {
  form: FormState;
  errors: Record<string, string>;
  split: boolean;
  accountSections: OptionSection<string>[];
  categorySections: OptionSection<string>[];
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
  attachments?: React.ReactNode;
  attachmentCount?: number;
  onSplitChange?: (split: boolean) => void;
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
  splitBelow,
  onChange,
  onAccountChange,
}: Props) => {
  const { t } = useTranslation();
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
        {onSplitChange && requiresCategory(form.type) ? (
          <View className="flex-row items-center gap-3 border-b border-border px-3 py-1">
            <View className="h-[26px] w-[26px] items-center justify-center rounded-full bg-muted">
              <Icon name="ChartPie" size={14} color={theme.primary} />
            </View>

            <View className="flex-1">
              <ToggleRow
                label={t('transactions.split')}
                value={split}
                onValueChange={onSplitChange}
              />
            </View>
          </View>
        ) : null}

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
      </View>

      <Stack gap="inline">
        <Text variant="label" tone="muted">
          {t('transactions.status')}
        </Text>
        <Segmented
          value={form.status}
          onChange={(status) => onChange('status', status)}
          options={STATUS_MARKS.map((mark) => ({
            value: mark.status,
            label: t(mark.labelKey),
            tint: theme[mark.tone],
          }))}
        />
      </Stack>

      {splitBelow}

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

      <View className="flex-row items-center gap-2">
        <Pressable
          accessibilityRole="button"
          onPress={() => setOpenExtras((was) => !was)}
          className="flex-1 flex-row items-center gap-2 py-1 active:opacity-70"
        >
          <Icon
            name={openExtras ? 'ChevronUp' : 'ChevronDown'}
            size={16}
            color={theme.mutedForeground}
          />
          <Text variant="caption">{t('transactions.more')}</Text>
        </Pressable>

        {onAttach ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('transactions.addPhoto')}
            onPress={onAttach}
            className="h-9 flex-row items-center gap-2 rounded-lg border border-border px-3 active:opacity-70"
          >
            <Icon name="Paperclip" size={16} color={theme.foreground} />

            {attachmentCount > 0 ? (
              <Text variant="caption">{attachmentCount}</Text>
            ) : null}
          </Pressable>
        ) : null}
      </View>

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

      <View style={openExtras ? undefined : { display: 'none' }}>
        <Field
          label={t('transactions.note')}
          value={form.note}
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
