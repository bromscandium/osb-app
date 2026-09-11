import { View } from 'react-native';

import { asIconName } from '@/components/icons/names';
import { EntityBadge } from '@/components/rows/EntityBadge';
import { Text } from '@/components/ui/Text';
import { TransactionAmount } from '@/features/transactions/components/TransactionAmount';
import type { TransactionType } from '@/lib/db';
import { badgeFallbackFor } from '@/features/transactions/domain/direction';
import { formatUnsigned, type Micros } from '@/lib/money';

export interface TransactionFace {
  type: TransactionType;
  draft?: boolean;
  title: string;
  categoryName?: string | null;
  categoryIcon?: string | null;
  categoryColor?: string | null;
  accountName?: string | null;
  counterAccountName?: string | null;
  amount: Micros;
  currency: string;
  ownAmount?: Micros | null;
  ownCurrency?: string | null;
  when?: string | null;
  note?: string | null;
}

interface Props {
  face: TransactionFace;
  locale: string;
  badge?: React.ReactNode;
}

/**
 * One face for a transaction, worn wherever one is shown whole: the screen
 * that opens when you tap a row, and the draft the assistant proposes before
 * anything is written. A draft that looks like the thing it will become is
 * easier to check than a line of text describing it.
 */
export const TransactionCard = ({ face, locale, badge }: Props) => {
  const beneath = [face.accountName, face.categoryName]
    .filter(Boolean)
    .join(' · ');

  return (
    <View className="gap-3">
      <View className="flex-row items-center gap-3">
        {badge ?? (
          <EntityBadge
            name={face.categoryName ?? face.title}
            icon={asIconName(face.categoryIcon ?? null)}
            color={face.categoryColor ?? null}
            fallback={badgeFallbackFor(face.type)}
            size={44}
          />
        )}

        <View className="flex-1">
          <Text variant="label" numberOfLines={2}>
            {face.title}
          </Text>

          {face.type === 'transfer' && face.counterAccountName ? (
            <Text variant="caption" numberOfLines={1}>
              {`${face.accountName ?? ''} → ${face.counterAccountName}`}
            </Text>
          ) : beneath ? (
            <Text variant="caption" numberOfLines={1}>
              {beneath}
            </Text>
          ) : null}
        </View>

        <View className="items-end">
          <TransactionAmount
            type={face.type}
            draft={face.draft === true}
            amount={face.amount}
            currency={face.currency}
            locale={locale}
          />

          {face.ownAmount != null &&
          face.ownCurrency &&
          face.ownCurrency !== face.currency ? (
            <Text variant="caption">
              {formatUnsigned(face.ownAmount, face.ownCurrency, { locale })}
            </Text>
          ) : null}
        </View>
      </View>

      {face.when ? <Text variant="caption">{face.when}</Text> : null}

      {face.note ? <Text>{face.note}</Text> : null}
    </View>
  );
};
