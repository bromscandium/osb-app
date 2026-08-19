import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { SearchBar } from '@/components/choice/SearchBar';
import { Loader } from '@/components/feedback/Loader';
import { asIconName } from '@/components/icons/names';
import { Screen } from '@/components/layout/Screen';
import { ScreenList } from '@/components/layout/ScreenList';
import { Confirm } from '@/components/overlays/Confirm';
import { useToast } from '@/components/overlays/Toast';
import { SelectRow } from '@/components/rows/SelectRow';
import { EntityBadge } from '@/components/rows/EntityBadge';
import { AccountTypeOverlay } from '@/features/accounts/components/AccountTypeOverlay';
import type { AccountTypeDraft } from '@/features/accounts/domain/type-draft';
import { useLiveData } from '@/hooks/useLiveData';
import {
  accountTypeListQuery,
  createAccountType,
  deleteAccountType,
  updateAccountType,
} from '@/lib/db/repositories/accounts';

const GROUP_LABELS = {
  asset: 'accounts.assets',
  liability: 'accounts.liabilities',
  unaccounted: 'accounts.unaccounted',
} as const;

const AccountTypesScreen = () => {
  const { t } = useTranslation();
  const toast = useToast();
  const [editing, setEditing] = useState<AccountTypeDraft | null>(null);
  const [opened, setOpened] = useState(0);
  const [removing, setRemoving] = useState<AccountTypeDraft | null>(null);
  const [query, setQuery] = useState('');

  const { data: types } = useLiveData(
    () => accountTypeListQuery(),
    ['account_types', 'accounts'],
  );

  const held = useMemo(() => types ?? [], [types]);

  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return held;

    return held.filter((type) => type.name.toLowerCase().includes(needle));
  }, [held, query]);

  const open = (draft: AccountTypeDraft) => {
    setOpened((count) => count + 1);
    setEditing(draft);
  };

  const save = (draft: AccountTypeDraft) => {
    const values = {
      name: draft.name.trim(),
      group: draft.group,
      icon: draft.icon,
      spendable: draft.spendable,
    };

    const written = draft.id
      ? updateAccountType(draft.id, values)
      : createAccountType(values);

    void written.then(() => setEditing(null));
  };

  const remove = (draft: AccountTypeDraft) => {
    if (!draft.id) return;

    const moveTo = held.find((type) => type.id !== draft.id)?.id ?? null;

    if (draft.used > 0 && !moveTo) {
      toast(t('accounts.typeInUse'), 'error');
      return;
    }

    void deleteAccountType(draft.id, moveTo).then(() => {
      setRemoving(null);
      setEditing(null);
    });
  };

  return (
    <Screen padded={false} back title={t('accounts.typeTitle')}>
      {types === undefined ? (
        <View className="flex-1 items-center justify-center">
          <Loader />
        </View>
      ) : (
        <ScreenList
          data={rows}
          keyExtractor={(type) => type.id}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          renderItem={({ item }) => (
            <SelectRow
              name={item.name}
              subtitle={`${t(GROUP_LABELS[item.group])} · ${item.used}`}
              leading={
                <EntityBadge
                  name={item.name}
                  icon={asIconName(item.icon)}
                  color={null}
                  fallback="Wallet"
                  size={26}
                />
              }
              onPress={() =>
                open({
                  id: item.id,
                  name: item.name,
                  group: item.group,
                  icon: asIconName(item.icon),
                  spendable: item.spendable,
                  used: item.used,
                })
              }
            />
          )}
        />
      )}

      <SearchBar
        value={query}
        placeholder={t('common.search')}
        clearLabel={t('common.close')}
        createLabel={t('accounts.typeNew')}
        onChange={setQuery}
        onCreate={() =>
          open({
            id: null,
            name: '',
            group: 'asset',
            icon: null,
            spendable: true,
            used: 0,
          })
        }
      />

      <AccountTypeOverlay
        draft={editing}
        openKey={opened}
        onClose={() => setEditing(null)}
        onSave={save}
        onDelete={(draft) => setRemoving(draft)}
      />

      <Confirm
        visible={removing !== null}
        title={removing?.name ?? ''}
        hint={
          (removing?.used ?? 0) > 0
            ? t('accounts.typeMoveHint')
            : t('accounts.typeDeleteHint')
        }
        confirmLabel={t('common.delete')}
        cancelLabel={t('common.cancel')}
        destructive
        onCancel={() => setRemoving(null)}
        onConfirm={() => {
          if (removing) remove(removing);
        }}
      />
    </Screen>
  );
};

export default AccountTypesScreen;
