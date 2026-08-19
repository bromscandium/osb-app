import { useTranslation } from 'react-i18next';

import type { OptionSection } from '@/components/choice/OptionList';
import { PickerSheet } from '@/components/choice/PickerSheet';
import type { ExternalAccount } from '@/lib/providers/types';

interface OwnAccount {
  id: string;
  name: string;
  currency: string;
  archived: boolean | null;
  icon: string | null;
  color: string | null;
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

  const open = accounts.filter((own) => !own.archived);

  const asOption = (own: OwnAccount) => ({
    value: own.id,
    label: own.name,
    hint: own.currency,
    icon: own.icon,
    color: own.color,
  });

  const currencies = [...new Set(open.map((own) => own.currency))].sort(
    (a, b) =>
      Number(b === account?.currency) - Number(a === account?.currency) ||
      a.localeCompare(b),
  );

  const sections: OptionSection<string>[] = currencies.map((currency) => ({
    key: currency,
    title: currency,
    data: open.filter((own) => own.currency === currency).map(asOption),
  }));

  return (
    <PickerSheet
      visible={account !== null}
      label={t('connections.chooseAccount')}
      sections={sections}
      value={null}
      fallbackIcon="Wallet"
      searchPlaceholder={t('common.search')}
      onChange={onChoose}
      onClose={onClose}
    />
  );
};
