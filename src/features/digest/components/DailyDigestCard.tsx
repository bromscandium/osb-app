import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import {
  colorForName,
  isEntityColor,
} from '@/features/appearance/domain/entity-colors';
import {
  digestEmpty,
  type DigestSlice,
} from '@/features/digest/domain/daily-digest';
import { loadDailyDigest } from '@/features/digest/domain/load-digest';
import { CategoryStack } from '@/features/reports/components/CategoryStack';
import { useLiveData } from '@/hooks/useLiveData';
import type { Micros } from '@/lib/money';
import { formatUnsigned } from '@/lib/money/format';
import { useFormattingStore } from '@/store/formatting';
import { useTransactionPrefs } from '@/store/transaction-prefs';

const DOT = 8;

const paintOf = (slice: DigestSlice): string =>
  isEntityColor(slice.color) ? slice.color : colorForName(slice.name);

const Legend = ({
  slices,
  money,
}: {
  slices: readonly DigestSlice[];
  money: (slice: DigestSlice) => string;
}) => {
  return (
    <View className="gap-1">
      {slices.map((slice) => {
        const paint = paintOf(slice);

        return (
          <View key={slice.key} className="flex-row items-center gap-2">
            <View
              style={{
                width: DOT,
                height: DOT,
                borderRadius: DOT / 2,
                backgroundColor: paint,
              }}
            />
            <Text variant="caption" className="flex-1" numberOfLines={1}>
              {slice.name}
            </Text>
            <Text variant="caption" tone="expense">
              {money(slice)}
            </Text>
          </View>
        );
      })}
    </View>
  );
};

export const DailyDigestCard = () => {
  const { t, i18n } = useTranslation();
  const shown = useTransactionPrefs((state) => state.assistantDigest);
  const baseCurrency = useFormattingStore((state) => state.baseCurrency);

  const { data: digest } = useLiveData(
    () =>
      loadDailyDigest(new Date(), baseCurrency, {
        others: t('categories.other'),
        untitled: t('recurring.untitled'),
      }),
    ['transactions', 'recurrences', 'categories'],
    [baseCurrency, t],
    { enabled: shown },
  );

  if (!shown || !digest || digestEmpty(digest)) return null;

  const money = (amount: Micros, currency = baseCurrency) =>
    formatUnsigned(amount, currency, { locale: i18n.language });

  return (
    <Card className="mx-4 mt-4 gap-3">
      {digest.slices.length > 0 ? (
        <View className="gap-2">
          <View className="flex-row items-baseline justify-between">
            <Text variant="label">{t('digest.yesterday')}</Text>
            <Text variant="subheading" tone="expense">
              {money(digest.spent)}
            </Text>
          </View>
          <Legend
            slices={digest.slices}
            money={(slice) => money(slice.total)}
          />
          <CategoryStack
            data={digest.slices}
            chosen={[]}
            onPick={() => undefined}
          />
        </View>
      ) : null}

      {digest.due.length > 0 ? (
        <View className="gap-1">
          <Text variant="label">{t('digest.tomorrow')}</Text>
          {digest.due.map((due) => (
            <View key={due.id} className="flex-row justify-between gap-2">
              <Text variant="caption" className="flex-1" numberOfLines={1}>
                {due.name}
              </Text>
              <Text variant="caption" tone="expense">
                {money(due.amount, due.currency || baseCurrency)}
              </Text>
            </View>
          ))}
        </View>
      ) : null}

      {digest.drafts > 0 ? (
        <Text variant="caption">
          {t('notifications.draftsCount', { count: digest.drafts })}
        </Text>
      ) : null}
    </Card>
  );
};
