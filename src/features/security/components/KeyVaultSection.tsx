import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Segmented } from '@/components/choice/Segmented';
import { Confirm } from '@/components/overlays/Confirm';
import { useToast } from '@/components/overlays/Toast';
import { Stack } from '@/components/layout/Stack';
import { Section } from '@/components/rows/Section';
import { ToggleRow } from '@/components/rows/ToggleRow';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { SecretPrompt } from '@/features/security/components/SecretPrompt';
import {
  getWipeOnFailures,
  setWipeOnFailures,
} from '@/features/security/domain/lock';
import { sealEveryKey } from '@/features/settings/domain/key-store';
import {
  cancelReminder,
  scheduleReminder,
} from '@/features/security/domain/vault-reminder';
import {
  createVault,
  hoursLeft,
  lockVault,
  unlockVault,
  vaultExists,
  vaultExpiresAt,
  vaultWindow,
  wipeKeys,
  VAULT_WINDOWS,
  type VaultWindow,
} from '@/lib/secrets';

interface State {
  exists: boolean;
  hours: number;
  days: VaultWindow;
  wipeOnFailures: boolean;
}

const EMPTY: State = {
  exists: false,
  hours: 0,
  days: 7,
  wipeOnFailures: false,
};

export const KeyVaultSection = () => {
  const { t } = useTranslation();
  const toast = useToast();

  const [state, setState] = useState<State>(EMPTY);
  const [asking, setAsking] = useState(false);
  const [wiping, setWiping] = useState(false);

  const load = async (): Promise<State> => {
    const [exists, days, wipe] = await Promise.all([
      vaultExists(),
      vaultWindow(),
      getWipeOnFailures(),
    ]);

    const expiresAt = await vaultExpiresAt();

    return {
      exists,
      days: VAULT_WINDOWS.find((value) => value === days) ?? EMPTY.days,
      hours: hoursLeft(expiresAt, new Date()),
      wipeOnFailures: wipe,
    };
  };

  const refresh = useCallback(async () => {
    setState(await load());
  }, []);

  useEffect(() => {
    const settle = async () => setState(await load());

    void settle();
  }, []);

  const open = async (secret: string) => {
    setAsking(false);

    const done = state.exists
      ? await unlockVault(secret)
      : (await createVault(secret, state.days), true);

    if (!done) {
      toast(t('security.keysLocked'), 'error');
      return;
    }

    await sealEveryKey();
    await scheduleReminder(
      await vaultExpiresAt(),
      t('security.reminderTitle'),
      t('security.reminderBody'),
    );
    await refresh();
  };

  return (
    <Section title={t('security.keyVault')} hint={t('security.keyVaultHint')}>
      <SecretPrompt
        visible={asking}
        title={t('security.keyVault')}
        hint={t('security.keyVaultHint')}
        confirmLabel={t('security.unlockKeys')}
        onCancel={() => setAsking(false)}
        onConfirm={(secret) => void open(secret)}
      />

      <Confirm
        visible={wiping}
        destructive
        title={t('security.wipeKeysConfirm')}
        hint={t('security.wipeKeysHint')}
        confirmLabel={t('security.wipeKeys')}
        cancelLabel={t('common.cancel')}
        onCancel={() => setWiping(false)}
        onConfirm={() => {
          setWiping(false);
          void wipeKeys()
            .then(cancelReminder)
            .then(refresh)
            .then(() => toast(t('security.wipeKeys'), 'success'));
        }}
      />

      <Stack gap="field">
        <Text variant="caption">
          {state.hours > 0
            ? t('security.keysUnlocked', { hours: state.hours })
            : t('security.keysLocked')}
        </Text>

        <Text variant="label">{t('security.keyWindow')}</Text>
        <Segmented
          value={String(state.days)}
          onChange={(value) =>
            setState((current) => ({
              ...current,
              days: Number(value) as VaultWindow,
            }))
          }
          options={VAULT_WINDOWS.map((value) => ({
            value: String(value),
            label: String(value),
          }))}
        />

        <Button
          label={t('security.unlockKeys')}
          onPress={() => setAsking(true)}
        />

        {state.hours > 0 ? (
          <Button
            variant="outline"
            label={t('security.lockKeys')}
            onPress={() => void lockVault().then(cancelReminder).then(refresh)}
          />
        ) : null}

        <ToggleRow
          label={t('security.wipeOnFailures')}
          value={state.wipeOnFailures}
          onValueChange={(value) => {
            setState((current) => ({ ...current, wipeOnFailures: value }));
            void setWipeOnFailures(value);
          }}
        />

        <Button
          variant="destructive"
          label={t('security.wipeKeys')}
          onPress={() => setWiping(true)}
        />
      </Stack>
    </Section>
  );
};
