import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';

/**
 * A live sample of the components a colour choice actually affects, so a
 * palette is judged on buttons, chips and amounts rather than on a swatch.
 */
export const ThemePreview = () => {
  const { t } = useTranslation();

  return (
    <View className="gap-3 rounded-xl border border-border bg-background p-3">
      <View className="flex-row items-center justify-between">
        <Text variant="subheading">{t('appearance.previewHeading')}</Text>
        <Text tone="expense">- 342.60</Text>
      </View>

      <Text variant="caption">{t('appearance.previewBody')}</Text>

      <View className="flex-row gap-3">
        <Text tone="income">+ 1 250.00</Text>
        <Text tone="transfer">→ 500.00</Text>
      </View>

      <View className="flex-row gap-2">
        <View className="rounded-full border border-primary bg-secondary px-3 py-2">
          <Text variant="label" tone="primary">
            {t('transactions.type.expense')}
          </Text>
        </View>
        <View className="rounded-full border border-border px-3 py-2">
          <Text variant="label" tone="muted">
            {t('transactions.type.income')}
          </Text>
        </View>
      </View>

      <Input placeholder={t('transactions.search')} editable={false} />

      <View className="flex-row gap-2">
        <View className="flex-1">
          <Button label={t('common.save')} />
        </View>
        <View className="flex-1">
          <Button variant="outline" label={t('common.cancel')} />
        </View>
      </View>
    </View>
  );
};
