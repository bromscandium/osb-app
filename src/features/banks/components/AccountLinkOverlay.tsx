import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Overlay } from '@/components/overlays/Overlay';
import { OverlayBody } from '@/components/overlays/OverlayBody';
import { OverlayTitle } from '@/components/overlays/OverlayTitle';
import { SelectRow } from '@/components/rows/SelectRow';
import { Text } from '@/components/ui/Text';
import type { ExternalAccount } from '@/lib/providers/types';

interface OwnAccount {
  id: string;
  name: string;
  currency: string;
  archived: boolean | null;
}

interface Props {
  account: ExternalAccount | null;
  accounts: readonly OwnAccount[];
  onClose: () => void;
  onChoose: (accountId: string) => void;
}

export const AccountLinkOverlay = ({
  account,
  accounts,
  onClose,
  onChoose,
}: Props) => {
  const { t } = useTranslation();

  const matching = accounts.filter(
    (own) => !own.archived && own.currency === account?.currency,
  );

  const rest = accounts.filter(
    (own) => !own.archived && own.currency !== account?.currency,
  );

  return (
    <Overlay visible={account !== null} onClose={onClose}>
      <OverlayTitle>{t('connections.chooseAccount')}</OverlayTitle>

      <OverlayBody>
        <View>
          {[...matching, ...rest].map((own) => (
            <SelectRow
              key={own.id}
              name={own.name}
              subtitle={own.currency}
              trailing={
                own.currency === account?.currency ? null : own.currency
              }
              onPress={() => onChoose(own.id)}
            />
          ))}

          {matching.length + rest.length === 0 ? (
            <Text variant="caption">{t('accounts.empty')}</Text>
          ) : null}
        </View>
      </OverlayBody>
    </Overlay>
  );
};
