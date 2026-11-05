import { View } from 'react-native';

import { useLiveQuery } from '@/lib/db/live';

import { BankConnectRow } from '@/features/banks/components/BankConnectRow';
import {
  connectableNow,
  institutions,
} from '@/features/banks/domain/institutions';
import { connectionListQuery } from '@/lib/db/repositories/connections';

interface Props {
  onConnected: (connectionId: string) => void;
}

export const InstitutionList = ({ onConnected }: Props) => {
  const { data: held } = useLiveQuery(connectionListQuery());

  const connected = new Set((held ?? []).map((row) => row.institutionId));

  return (
    <View className="gap-6">
      {institutions.filter(connectableNow).map((institution) => (
        <BankConnectRow
          key={institution.id}
          institution={institution}
          connected={connected.has(institution.id)}
          onConnected={onConnected}
        />
      ))}
    </View>
  );
};
