import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { SecretField } from '@/components/fields/SecretField';
import { Confirm } from '@/components/overlays/Confirm';
import { Overlay } from '@/components/overlays/Overlay';
import { useToast } from '@/components/overlays/Toast';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import {
  forgetCredentials,
  readCredentials,
  writeCredentials,
} from '@/features/banks/domain/credentials';
import { forgetReported } from '@/features/banks/domain/reported';
import { FAILURE_LABELS, listAccounts } from '@/features/banks/domain/sync';
import { syncBackgroundTask } from '@/features/background/register';
import {
  connectionForInstitution,
  createConnection,
  deleteConnection,
} from '@/lib/db/repositories/connections';
import { useTransactionPrefs } from '@/store/transaction-prefs';
import { providerById } from '@/lib/providers/registry';

interface Props {
  connectionId: string | null;
  institutionId: string;
  providerId: string;
  label: string;
  visible: boolean;
  onClose: () => void;
}

export const ConnectionSheet = ({
  connectionId,
  institutionId,
  providerId,
  label,
  visible,
  onClose,
}: Props) => {
  const { t } = useTranslation();
  const draftFirst = useTransactionPrefs((state) => state.bankDraftFirst);
  const toast = useToast();
  const [typed, setTyped] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState(false);

  const fields = providerById(providerId)?.fields ?? [];

  useEffect(() => {
    if (!visible || !connectionId) return;

    void readCredentials(connectionId, providerId).then((state) =>
      setTyped(state.kind === 'open' ? { ...state.values } : {}),
    );
  }, [visible, connectionId, providerId]);

  const check = async () => {
    setBusy(true);
    const found = await listAccounts(providerId, typed);
    setBusy(false);

    if (found.ok) toast(t('apiKeys.keyValid'), 'success');
    else toast(t(FAILURE_LABELS[found.error.kind]), 'error');
  };

  const save = async () => {
    if (busy) return;
    setBusy(true);

    const id =
      connectionId ??
      (await connectionForInstitution(institutionId)) ??
      (await createConnection({
        providerId,
        institutionId,
        label,
        writeAs: draftFirst ? 'draft' : 'accepted',
      }));

    await writeCredentials(id, typed);
    await syncBackgroundTask();
    setBusy(false);
    onClose();
  };

  const disconnect = async () => {
    setRemoving(false);
    if (!connectionId) return;

    await forgetCredentials(connectionId);
    await forgetReported(connectionId);
    await deleteConnection(connectionId);
    await syncBackgroundTask();
    onClose();
  };

  const disconnect = async () => {
    setRemoving(false);
    if (!connectionId) return;

    await forgetCredentials(connectionId);
    await forgetReported(connectionId);
    await deleteConnection(connectionId);
    await syncBackgroundTask();
    onClose();
  };

  return (
    <Overlay visible={visible} onClose={onClose}>
      <View className="gap-3">
        {fields.map((field) => {
          const set = (value: string) =>
            setTyped((held) => ({ ...held, [field.id]: value }));

          return field.secret ? (
            <SecretField
              key={field.id}
              revealLabel={t('security.reveal')}
              hideLabel={t('security.hide')}
              placeholder={t(field.labelKey)}
              value={typed[field.id] ?? ''}
              onChangeText={set}
            />
          ) : (
            <Input
              key={field.id}
              placeholder={t(field.labelKey)}
              value={typed[field.id] ?? ''}
              autoCapitalize="none"
              autoCorrect={false}
              onChangeText={set}
            />
          );
        })}

        <View className="flex-row gap-2">
          <View className="flex-1">
            <Button
              variant="outline"
              label={t('apiKeys.check')}
              disabled={busy}
              onPress={() => void check()}
            />
          </View>
          <View className="flex-1">
            <Button
              label={t('common.save')}
              disabled={busy}
              onPress={() => void save()}
            />
          </View>
        </View>

        {connectionId ? (
          <Button
            variant="outline"
            label={t('connections.disconnect')}
            onPress={() => setRemoving(true)}
          />
        ) : null}
      </View>

      <Confirm
        visible={removing}
        destructive
        onCancel={() => setRemoving(false)}
        onConfirm={disconnect}
      />
    </Overlay>
  );
};
