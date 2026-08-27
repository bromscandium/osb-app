import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { asIconName } from '@/components/icons/names';
import { Loader } from '@/components/feedback/Loader';
import { Screen } from '@/components/layout/Screen';
import { Confirm } from '@/components/overlays/Confirm';
import { Button } from '@/components/ui/Button';
import { useFilterStore } from '@/store/filters';
import { EmptyState } from '@/components/states/EmptyState';
import { AccountForm } from '@/features/accounts/components/AccountForm';
import { ConnectionRow } from '@/features/accounts/components/ConnectionRow';
import { CorrectionOverlay } from '@/features/accounts/components/CorrectionOverlay';
import {
  accountListQuery,
  accountQuery,
  archiveAccount,
  deleteAccount,
  restoreAccount,
  updateAccount,
} from '@/lib/db/repositories/accounts';
import { latestCorrectionQuery } from '@/lib/db/repositories/corrections';
import { useLiveData } from '@/hooks/useLiveData';
import { fromMicros, microsFromRaw } from '@/lib/money';

const EditAccountScreen = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const patchFilter = useFilterStore((state) => state.patch);
  const [removing, setRemoving] = useState(false);
  const [correcting, setCorrecting] = useState(false);
  const { id } = useLocalSearchParams<{ id: string }>();

  const { data: rows } = useLiveData(
    () => accountQuery(id),
    ['accounts'],
    [id],
  );
  const data = rows?.[0] ?? null;

  const { data: listed } = useLiveData(
    () => accountListQuery(),
    ['accounts', 'transactions'],
  );

  const standing = (listed ?? []).find((row) => row.id === id) ?? null;

  const { data: corrections } = useLiveData(
    () => latestCorrectionQuery(id),
    ['transactions'],
    [id],
  );

  const held = corrections?.[0] ?? null;

  if (rows === undefined) {
    return (
      <Screen>
        <View className="flex-1 items-center justify-center">
          <Loader />
        </View>
      </Screen>
    );
  }

  if (!data) {
    return (
      <Screen back title={t('accounts.edit')}>
        <EmptyState icon="Wallet" title={t('accounts.notFound')} />
      </Screen>
    );
  }

  return (
    <Screen scroll back title={t('accounts.edit')}>
      <View className="pb-3 pt-3">
        <Button
          variant="outline"
          label={t('common.viewTransactions')}
          onPress={() => {
            patchFilter({ accountIds: [data.id] });
            router.push('/');
          }}
        />
      </View>

      <View className="pb-3">
        <Button
          variant="outline"
          label={t('accounts.correction')}
          onPress={() => setCorrecting(true)}
        />
      </View>

      <CorrectionOverlay
        visible={correcting}
        accountId={data.id}
        currency={data.currency}
        opening={standing?.openingBalance ?? 0}
        movement={
          (standing?.movement ?? 0) +
          (standing?.counterMovement ?? 0) -
          (held?.accountAmount ?? 0) -
          (held?.counterAmount ?? 0)
        }
        correctionId={held?.id ?? null}
        counted={held?.counted ?? true}
        onClose={() => setCorrecting(false)}
      />

      <View className="pb-3">
        <ConnectionRow accountId={data.id} connectionId={data.connectionId} />
      </View>

      <AccountForm
        submitLabel={t('common.save')}
        initial={{
          archived: Boolean(data.archived),
          name: data.name,
          typeId: data.typeId,
          currency: data.currency,
          openingBalance: fromMicros(
            microsFromRaw(data.openingBalance),
          ).toFixed(2),
          hidden: data.hidden,
          icon: asIconName(data.icon),
          color: data.color,
        }}
        onSubmit={async (values) => {
          await updateAccount(data.id, values);
          router.back();
        }}
        onRestore={async () => {
          await restoreAccount(data.id);
          router.back();
        }}
        onArchive={async () => {
          await archiveAccount(data.id);
          router.back();
        }}
        onDelete={() => setRemoving(true)}
      />

      <Confirm
        visible={removing}
        title={data.name}
        hint={t('accounts.deleteHint')}
        confirmLabel={t('common.delete')}
        cancelLabel={t('common.cancel')}
        destructive
        onCancel={() => setRemoving(false)}
        onConfirm={async () => {
          setRemoving(false);
          await deleteAccount(data.id);
          router.back();
        }}
      />
    </Screen>
  );
};

export default EditAccountScreen;
