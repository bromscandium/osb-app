import { syncBackgroundTask } from '@/features/background/register';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Overlay } from '@/components/overlays/Overlay';
import { OverlayBody } from '@/components/overlays/OverlayBody';
import { OverlayTitle } from '@/components/overlays/OverlayTitle';
import { SecretField } from '@/components/fields/SecretField';
import { Field } from '@/components/fields/Field';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { useToast } from '@/components/overlays/Toast';
import type { Institution } from '@/features/banks/domain/institutions';
import { writeCredentials } from '@/features/banks/domain/credentials';
import { FAILURE_LABELS, listAccounts } from '@/features/banks/domain/sync';
import {
  connectionForInstitution,
  createConnection,
  deleteConnection,
} from '@/lib/db/repositories/connections';
import { providerById } from '@/lib/providers/registry';
import { useTransactionPrefs } from '@/store/transaction-prefs';

interface Props {
  institution: Institution | null;
  onClose: () => void;
  onConnected: (connectionId: string) => void;
}

export const ConnectOverlay = ({
  institution,
  onClose,
  onConnected,
}: Props) => {
  const { t } = useTranslation();
  const toast = useToast();
  const draftFirst = useTransactionPrefs((state) => state.bankDraftFirst);
  const [typed, setTyped] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const provider = providerById(institution?.providerId ?? null);
  const ready =
    provider !== null &&
    provider.fields.every((field) => (typed[field.id] ?? '').trim().length > 0);

  const close = () => {
    setTyped({});
    setBusy(false);
    onClose();
  };

  const connect = async () => {
    if (!provider || !institution) return;

    setBusy(true);
    const found = await listAccounts(provider.id, typed);

    if (!found.ok) {
      setBusy(false);
      toast(t(FAILURE_LABELS[found.error.kind]), 'error');
      return;
    }

    const held = await connectionForInstitution(institution.id);

    const id =
      held ??
      (await createConnection({
        providerId: provider.id,
        institutionId: institution.id,
        label: institution.name,
        writeAs: draftFirst ? 'draft' : 'accepted',
      }));

    if ((await writeCredentials(id, typed)) === 'locked') {
      if (!held) await deleteConnection(id);
      setBusy(false);
      toast(t('security.keysLocked'), 'error');
      return;
    }

    await syncBackgroundTask();

    setBusy(false);
    close();
    onConnected(id);
  };

  return (
    <Overlay visible={institution !== null} onClose={close}>
      <OverlayTitle>{institution?.name ?? ''}</OverlayTitle>

      <OverlayBody>
        <View className="gap-3">
          <Text variant="caption">
            {institution ? t(institution.hintKey) : ''}
          </Text>

          {provider?.fields.map((field) =>
            field.secret ? (
              <SecretField
                key={field.id}
                label={t(field.labelKey)}
                revealLabel={t('security.reveal')}
                hideLabel={t('security.hide')}
                value={typed[field.id] ?? ''}
                onChangeText={(value) =>
                  setTyped((held) => ({ ...held, [field.id]: value }))
                }
              />
            ) : (
              <Field
                key={field.id}
                label={t(field.labelKey)}
                value={typed[field.id] ?? ''}
                autoCapitalize="none"
                autoCorrect={false}
                onChangeText={(value) =>
                  setTyped((held) => ({ ...held, [field.id]: value }))
                }
              />
            ),
          )}

          <View className="flex-row gap-2 pt-2">
            <View className="flex-1">
              <Button
                variant="outline"
                label={t('common.cancel')}
                onPress={close}
              />
            </View>
            <View className="flex-1">
              <Button
                label={
                  busy ? t('connections.connecting') : t('connections.add')
                }
                disabled={!ready || busy}
                onPress={() => void connect()}
              />
            </View>
          </View>
        </View>
      </OverlayBody>
    </Overlay>
  );
};
