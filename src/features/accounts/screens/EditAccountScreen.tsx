import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { asIconName } from '@/components/icons/names';
import { Loader } from '@/components/feedback/Loader';
import { Screen } from '@/components/layout/Screen';
import { Confirm } from '@/components/overlays/Confirm';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { useTheme } from '@/lib/theme';
import { useFilterStore } from '@/store/filters';
import { EmptyState } from '@/components/states/EmptyState';
import { AccountForm } from '@/features/accounts/components/AccountForm';
import { CorrectionOverlay } from '@/features/accounts/components/CorrectionOverlay';
import {
  accountListQuery,
  accountQuery,
  archiveAccount,
  deleteAccount,
  restoreAccount,
  updateAccount,
} from '@/lib/db/repositories/accounts';
import { useLiveData } from '@/hooks/useLiveData';
import { fromMicros, microsFromRaw } from '@/lib/money';

type Standing = Awaited<ReturnType<typeof accountListQuery>>[number] | null;

const openingOf = (standing: Standing): number => standing?.openingBalance ?? 0;

const movementOf = (standing: Standing): number =>
  (standing?.movement ?? 0) + (standing?.counterMovement ?? 0);

interface ActionsProps {
  archived: boolean;
  onSave: () => void;
  onArchive: () => void;
  onRemove: () => void;
}

const EditActions = ({
  archived,
  onSave,
  onArchive,
  onRemove,
}: ActionsProps) => {
  const { t } = useTranslation();
  const theme = useTheme();

  return (
    <View className="flex-row items-center gap-1">
      <IconButton
        icon="Check"
        label={t('common.save')}
        tone={theme.primary}
        onPress={onSave}
      />

      <IconButton
        icon={archived ? 'ArchiveRestore' : 'Archive'}
        label={archived ? t('common.restore') : t('accounts.archive')}
        tone={theme.mutedForeground}
        onPress={onArchive}
      />

      {archived ? (
        <IconButton
          icon="Trash2"
          label={t('common.delete')}
          tone={theme.destructive}
          onPress={onRemove}
        />
      ) : null}
    </View>
  );
};

const EditAccountScreen = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const patchFilter = useFilterStore((state) => state.patch);
  const [removing, setRemoving] = useState(false);
  const [correcting, setCorrecting] = useState(false);
  const save = useRef<(() => void) | null>(null);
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

  const archived = Boolean(data.archived);

  return (
    <Screen
      scroll
      back
      title={t('accounts.edit')}
      action={
        <EditActions
          archived={archived}
          onSave={() => save.current?.()}
          onArchive={() => {
            void (
              archived ? restoreAccount(data.id) : archiveAccount(data.id)
            ).then(() => router.back());
          }}
          onRemove={() => setRemoving(true)}
        />
      }
    >
      <CorrectionOverlay
        visible={correcting}
        accountId={data.id}
        currency={data.currency}
        opening={openingOf(standing)}
        movement={movementOf(standing)}
        onClose={() => setCorrecting(false)}
      />

      <AccountForm
        actions={false}
        bindSubmit={(run) => {
          save.current = run;
        }}
        footer={
          <View className="flex-row gap-3">
            <View className="flex-1">
              <Button
                variant="outline"
                label={t('common.viewTransactions')}
                onPress={() => {
                  patchFilter({ accountIds: [data.id] });
                  router.push('/');
                }}
              />
            </View>

            <View className="flex-1">
              <Button
                variant="outline"
                label={t('accounts.correction')}
                onPress={() => setCorrecting(true)}
              />
            </View>
          </View>
        }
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
