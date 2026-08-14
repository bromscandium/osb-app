import { View } from 'react-native';

import { asIconName } from '@/components/icons/names';
import { EntityBadge } from '@/components/rows/EntityBadge';
import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { balanceTone } from '@/features/accounts/domain/balance-tone';
import { formatUnsigned, microsFromRaw, type Micros } from '@/lib/money';

export interface WorthGroup {
  key: string;
  title: string;
  icon: string | null;
  total: number;
}

interface Props {
  label: string;
  total: Micros;
  groups: readonly WorthGroup[];
  currency: string;
  locale: string;
}

export const NetWorthHeader = ({
  label,
  total,
  groups,
  currency,
  locale,
}: Props) => (
  <View className="mb-2 mt-2 gap-2">
    <Card>
      <Text variant="label" tone="muted">
        {label}
      </Text>
      <Text variant="title" tone={balanceTone(total)}>
        {formatUnsigned(total, currency, { locale })}
      </Text>
    </Card>

    <View className="flex-row flex-wrap gap-2">
      {groups.map((group) => {
        const amount = microsFromRaw(group.total);

        return (
          <Card key={group.key} className="min-w-[46%] flex-1 p-3">
            <View className="flex-row items-center gap-2">
              <EntityBadge
                name={group.title}
                icon={asIconName(group.icon)}
                color={null}
                fallback="Wallet"
                size={26}
              />

              <Text variant="caption" numberOfLines={1} className="flex-1">
                {group.title}
              </Text>
            </View>

            <Text variant="label" tone={balanceTone(amount)} className="pt-1">
              {formatUnsigned(amount, currency, { locale })}
            </Text>
          </Card>
        );
      })}
    </View>
  </View>
);
