import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AmountField } from '@/components/fields/AmountField';
import { CalendarField } from '@/components/fields/CalendarField';
import { TimeField } from '@/components/fields/TimeField';
import { LAYOUT } from '@/config/spacing';
import { cn } from '@/lib/cn';
import type { FormState } from './TransactionForm';

interface Props {
  form: FormState;
  error?: string;
  onChange: <K extends keyof FormState>(key: K, value: FormState[K]) => void;
}

export const TransactionAmountFields = ({ form, error, onChange }: Props) => {
  const { t, i18n } = useTranslation();

  return (
    <>
      <AmountField
        label={t('transactions.amount')}
        value={form.amount}
        currency={form.currency}
        doneLabel={t('common.done')}
        error={error}
        onChange={(value) => onChange('amount', value)}
      />

      <View className={cn('flex-row', LAYOUT.inlineGap)}>
        <View className="flex-1">
          <CalendarField
            label={t('transactions.date')}
            value={form.occurredAt}
            locale={i18n.language}
            todayLabel={t('common.today')}
            closeLabel={t('common.close')}
            onChange={(value) => onChange('occurredAt', value)}
          />
        </View>

        <View className="flex-1">
          <TimeField
            label={t('transactions.time')}
            value={form.occurredAt}
            locale={i18n.language}
            nowLabel={t('common.now')}
            saveLabel={t('common.save')}
            closeLabel={t('common.close')}
            onChange={(value) => onChange('occurredAt', value)}
          />
        </View>
      </View>
    </>
  );
};
