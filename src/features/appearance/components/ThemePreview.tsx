/* eslint-disable i18next/no-literal-string */
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Icon } from '@/components/icons/Icon';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Text } from '@/components/ui/Text';
import { LAYOUT } from '@/config/spacing';
import { useTheme, type ThemeColor } from '@/lib/theme';

const SWATCHES: ThemeColor[] = [
  'background',
  'card',
  'cardElevated',
  'primary',
  'accent',
  'muted',
  'border',
  'income',
  'expense',
  'transfer',
  'destructive',
];

export const ThemePreview = () => {
  const { t } = useTranslation();
  const theme = useTheme();

  return (
    <View className="gap-4">
      <Card>
        <View className="flex-row items-center justify-between">
          <Text variant="subheading">{t('appearance.previewHeading')}</Text>
          <Text tone="expense">- 342.60</Text>
        </View>

        <Text variant="caption">{t('appearance.previewBody')}</Text>

        <View className={`flex-row pt-3 ${LAYOUT.sectionGap}`}>
          <Text tone="income">+ 1 250.00</Text>
          <Text tone="transfer">→ 500.00</Text>
          <Text tone="destructive">! 99.00</Text>
        </View>
      </Card>

      <Card>
        <View className={`flex-row ${LAYOUT.inlineGap}`}>
          <View className="rounded-full border border-primary bg-secondary px-4 py-2">
            <Text variant="label" tone="primary">
              {t('transactions.type.expense')}
            </Text>
          </View>
          <View className="rounded-full border border-border px-4 py-2">
            <Text variant="label" tone="muted">
              {t('transactions.type.income')}
            </Text>
          </View>
        </View>

        <View className="pt-3">
          <Input placeholder={t('transactions.search')} editable={false} />
        </View>

        <View className={`flex-row pt-3 ${LAYOUT.inlineGap}`}>
          <View className="flex-1">
            <Button label={t('common.save')} />
          </View>
          <View className="flex-1">
            <Button variant="outline" label={t('common.cancel')} />
          </View>
        </View>
      </Card>

      <Card>
        <View className={`flex-row items-center ${LAYOUT.inlineGap}`}>
          <Icon name="Wallet" size={22} color={theme.primary} />
          <View className="flex-1">
            <Text variant="label">{t('appearance.previewHeading')}</Text>
            <Text variant="caption">{t('appearance.previewBody')}</Text>
          </View>
          <Text tone="income">+ 1 250.00</Text>
        </View>
      </Card>

      <Card>
        <View className={LAYOUT.inlineGap}>
          <View className="flex-row items-center justify-between">
            <Text variant="label">{t('transactions.type.income')}</Text>
            <Text tone="income">+ 1 250.00</Text>
          </View>
          <View className="flex-row items-center justify-between">
            <Text variant="label">{t('transactions.type.expense')}</Text>
            <Text tone="expense">- 342.60</Text>
          </View>
          <View className="flex-row items-center justify-between">
            <Text variant="label">{t('transactions.type.transfer')}</Text>
            <Text tone="transfer">→ 500.00</Text>
          </View>
        </View>
      </Card>

      <Card>
        <View className="flex-row flex-wrap gap-3">
          {SWATCHES.map((token) => (
            <View key={token} className="items-center gap-1">
              <View
                className="h-10 w-10 rounded-lg border border-border"
                style={{ backgroundColor: theme[token] }}
              />
              <Text variant="caption">{token}</Text>
            </View>
          ))}
        </View>
      </Card>
    </View>
  );
};
