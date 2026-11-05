import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AmountField } from '@/components/fields/AmountField';
import { CalendarField } from '@/components/fields/CalendarField';
import { PickerField } from '@/components/fields/PickerField';
import type { Option } from '@/components/choice/OptionList';
import { TimeField } from '@/components/fields/TimeField';
import { LAYOUT } from '@/config/spacing';
import { cn } from '@/lib/cn';
import type { FormState } from './TransactionForm';
import { SignButton } from './SignButton';

interface Props {
  form: FormState;
  signable: boolean;
  error?: string;
  currencyOptions: Option<string>[];
  onCurrencyChange: (code: string) => void;
  onChange: <K extends keyof FormState>(key: K, value: FormState[K]) => void;
}

export const TransactionAmountFields = ({
  form,
  signable,
  error,
  currencyOptions,
  onCurrencyChange,
  onChange,
}: Props) => {
  const { t } = useTranslation();

  return (
    <>
      <View className={cn('flex-row items-end', LAYOUT.inlineGap)}>
        <View className="flex-1">
          <AmountField
            label={t('transactions.amount')}
            quiet
            value={form.amount}
            doneLabel={t('common.done')}
            clearLabel={t('common.clear')}
            error={error}
            leading={
              signable ? (
                <SignButton
                  income={!form.negative}
                  onPress={() => onChange('negative', !form.negative)}
                />
              ) : null
            }
            onChange={(value) => onChange('amount', value)}
          />
        </View>

        <View className="w-28">
          <PickerField
            label={t('transactions.currency')}
            quiet
            placeholder={t('transactions.currency')}
            searchPlaceholder={t('common.search')}
            options={currencyOptions}
            value={form.currency}
            onChange={onCurrencyChange}
          />
        </View>
      </View>
    </>
  );
};

export const TransactionDateFields = ({
  form,
  onChange,
}: Pick<Props, 'form' | 'onChange'>) => {
  const { t, i18n } = useTranslation();

  return (
    <View className={cn('flex-row', LAYOUT.inlineGap)}>
      <View className="flex-1">
        <CalendarField
          label={t('transactions.date')}
          quiet
          value={form.occurredAt}
          locale={i18n.language}
          todayLabel={t('common.today')}
          onChange={(value) => onChange('occurredAt', value)}
        />
      </View>

      <View className="flex-1">
        <TimeField
          label={t('transactions.time')}
          quiet
          value={form.occurredAt}
          locale={i18n.language}
          nowLabel={t('common.now')}
          onChange={(value) => onChange('occurredAt', value)}
        />
      </View>
    </View>
  );
};
