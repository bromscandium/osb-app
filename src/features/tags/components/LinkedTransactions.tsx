import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Stack } from '@/components/layout/Stack';

import { ScrollArea } from '@/components/layout/ScrollArea';
import { Text } from '@/components/ui/Text';
import { LAYOUT } from '@/config/spacing';
import { formatMoney, microsFromRaw } from '@/lib/money';

export interface LinkedRow {
  id: string;
  amount: number;
  currency: string;
  occurredAt: string;
  note: string | null;
  accountName: string | null;
  categoryName: string | null;
}

interface Props {
  rows: readonly LinkedRow[];
  locale: string;
}

export const LinkedTransactions = ({ rows, locale }: Props) => {
  const { t } = useTranslation();

  const when = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' });

  return (
    <Stack gap="inline">
      <Text variant="label" tone="muted">
        {t('tags.linked')}
      </Text>

      {rows.length === 0 ? (
        <Text variant="caption">{t('tags.noLinked')}</Text>
      ) : (
        <ScrollArea className="max-h-56">
          {rows.map((row) => (
            <View
              key={row.id}
              className={`flex-row items-center border-b border-border py-2 ${LAYOUT.inlineGap}`}
            >
              <View className="flex-1">
                <Text numberOfLines={1}>
                  {row.categoryName ?? row.note ?? row.accountName}
                </Text>
                <Text variant="caption">
                  {when.format(new Date(row.occurredAt))}
                </Text>
              </View>

              <Text variant="caption">
                {formatMoney(microsFromRaw(row.amount), row.currency, {
                  locale,
                })}
              </Text>
            </View>
          ))}
        </ScrollArea>
      )}
    </Stack>
  );
};
