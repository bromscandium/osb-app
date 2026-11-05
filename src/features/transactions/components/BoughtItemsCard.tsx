import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import {
  NO_PRICE,
  pricedTotal,
  type BoughtItem,
} from '@/features/transactions/domain/priced-items';
import { formatUnsigned, microsFromRaw, type Micros } from '@/lib/money';
import { useTheme } from '@/lib/theme';

interface Props {
  bought: readonly BoughtItem[];
  own: Micros;
  currency: string;
  locale: string;
  dot?: string;
  fee: { amount: Micros; currency: string } | null;
}

const ItemLine = ({
  item,
  currency,
  locale,
  dot,
}: {
  item: BoughtItem;
  currency: string;
  locale: string;
  dot?: string;
}) => {
  const theme = useTheme();

  return (
    <View className="flex-row items-center gap-3">
      <View
        className="h-2.5 w-2.5 rounded-full"
        style={{ backgroundColor: dot ?? theme.primary }}
      />
      <Text variant="label" className="flex-1">
        {item.name}
      </Text>
      <Text variant="label" tone={item.amount === null ? 'muted' : undefined}>
        {item.amount === null
          ? NO_PRICE
          : formatUnsigned(microsFromRaw(item.amount), currency, { locale })}
      </Text>
    </View>
  );
};

const ItemsTotal = ({
  countedUp,
  own,
  currency,
  locale,
}: {
  countedUp: number;
  own: Micros;
  currency: string;
  locale: string;
}) => {
  const { t } = useTranslation();

  return (
    <View className="gap-2 border-t border-border pt-3">
      <View className="flex-row items-center gap-3">
        <Text variant="label" tone="muted" className="flex-1">
          {t('transactions.itemsTotal')}
        </Text>
        <Text variant="label">
          {formatUnsigned(microsFromRaw(countedUp), currency, { locale })}
        </Text>
      </View>

      {countedUp === Math.abs(own) ? null : (
        <View className="flex-row items-center gap-3">
          <Text variant="caption" className="flex-1">
            {t('transactions.amount')}
          </Text>
          <Text variant="caption">
            {formatUnsigned(own, currency, { locale })}
          </Text>
        </View>
      )}
    </View>
  );
};

export const BoughtItemsCard = ({
  bought,
  own,
  currency,
  locale,
  dot,
  fee,
}: Props) => {
  const { t } = useTranslation();
  const countedUp = pricedTotal(bought);

  return (
    <Card className="p-4">
      <View className="gap-3">
        <Text variant="subheading">{t('settings.items')}</Text>

        {bought.map((item, at) => (
          <ItemLine
            key={`bought-${String(at)}`}
            item={item}
            currency={currency}
            locale={locale}
            dot={dot}
          />
        ))}

        {fee === null ? null : (
          <View className="flex-row items-center gap-3">
            <Text variant="label" tone="muted" className="flex-1">
              {t('transactions.fee')}
            </Text>
            <Text variant="label">
              {formatUnsigned(fee.amount, fee.currency, { locale })}
            </Text>
          </View>
        )}

        {countedUp === null ? null : (
          <ItemsTotal
            countedUp={countedUp}
            own={own}
            currency={currency}
            locale={locale}
          />
        )}
      </View>
    </Card>
  );
};
