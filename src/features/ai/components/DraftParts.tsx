import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { asIconName } from '@/components/icons/names';
import { EntityBadge } from '@/components/rows/EntityBadge';
import { Text } from '@/components/ui/Text';
import type { EntryPart } from '@/features/ai/domain/entry';
import { partsLeft } from '@/features/ai/domain/entry';
import { formatMoney, microsFromRaw, toMicros } from '@/lib/money';

export interface PartFace {
  accountCurrency: string | null;
  rate: number;
  categoryName: string | null;
  categoryIcon: string | null;
  categoryColor: string | null;
  accountName: string | null;
}

interface Props {
  parts: readonly EntryPart[];
  faces: readonly PartFace[];
  total: number;
  currency: string;
  locale: string;
}

export const DraftParts = ({
  parts,
  faces,
  total,
  currency,
  locale,
}: Props) => {
  const { t } = useTranslation();
  const left = partsLeft(total, parts);

  return (
    <View className="gap-2 rounded-lg border border-border p-3">
      {parts.map((part, at) => {
        const face = faces[at];

        return (
          <View
            key={`${at}-${part.amount}`}
            className="flex-row items-center gap-3"
          >
            <EntityBadge
              name={face?.categoryName ?? t('transactions.category')}
              icon={asIconName(face?.categoryIcon ?? null)}
              color={face?.categoryColor ?? null}
              fallback="Shapes"
              size={26}
            />

            <View className="flex-1">
              <Text numberOfLines={1}>
                {face?.categoryName ?? t('transactions.selectCategory')}
              </Text>

              {face?.accountName ? (
                <Text variant="caption" numberOfLines={1}>
                  {face.accountName}
                </Text>
              ) : null}
            </View>

            <Text tone={part.income ? 'income' : 'expense'}>
              {formatMoney(
                microsFromRaw(
                  (part.income ? 1 : -1) *
                    Number(toMicros(part.amount * (face?.rate ?? 1))),
                ),
                face?.accountCurrency ?? currency,
                { locale },
              )}
            </Text>
          </View>
        );
      })}

      {left === 0 ? null : (
        <Text variant="caption" tone="destructive">
          {t('transactions.splitRemaining', {
            amount: formatMoney(microsFromRaw(left), currency, { locale }),
          })}
        </Text>
      )}
    </View>
  );
};
