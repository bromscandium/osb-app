import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { asIconName } from '@/components/icons/names';
import { EntityBadge } from '@/components/rows/EntityBadge';
import { Text } from '@/components/ui/Text';
import type { EntryPart } from '@/features/ai/domain/entry';
import { partsLeft } from '@/features/ai/domain/entry';
import {
  formatMoney,
  formatUnsigned,
  microsFromRaw,
  toMicros,
} from '@/lib/money';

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

const BLANK: PartFace = {
  accountCurrency: null,
  rate: 1,
  categoryName: null,
  categoryIcon: null,
  categoryColor: null,
  accountName: null,
};

const signedAmount = (part: EntryPart, face: PartFace) =>
  microsFromRaw(
    (part.income ? 1 : -1) * Number(toMicros(part.amount * face.rate)),
  );

interface PartProps {
  part: EntryPart;
  face: PartFace;
  currency: string;
  locale: string;
}

const DraftPart = ({ part, face, currency, locale }: PartProps) => {
  const { t } = useTranslation();

  return (
    <View className="flex-row items-center gap-3">
      <EntityBadge
        name={face.categoryName ?? t('transactions.category')}
        icon={asIconName(face.categoryIcon)}
        color={face.categoryColor}
        fallback="Shapes"
        size={26}
      />

      <View className="flex-1">
        <Text numberOfLines={1}>
          {face.categoryName ?? t('transactions.selectCategory')}
        </Text>

        {face.accountName ? (
          <Text variant="caption" numberOfLines={1}>
            {face.accountName}
          </Text>
        ) : null}
      </View>

      <Text tone={part.income ? 'income' : 'expense'}>
        {formatUnsigned(
          signedAmount(part, face),
          face.accountCurrency ?? currency,
          { locale },
        )}
      </Text>
    </View>
  );
};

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
      {parts.map((part, at) => (
        <DraftPart
          key={`${at}-${part.amount}`}
          part={part}
          face={faces[at] ?? BLANK}
          currency={currency}
          locale={locale}
        />
      ))}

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
