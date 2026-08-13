import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Confirm } from '@/components/overlays/Confirm';
import { useToast } from '@/components/overlays/Toast';
import { useNoticePrefs } from '@/features/notifications/hooks/useNoticePrefs';
import { Field } from '@/components/fields/Field';
import { Stack } from '@/components/layout/Stack';
import { ToggleRow } from '@/components/rows/ToggleRow';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { SecretPrompt } from '@/features/security/components/SecretPrompt';
import {
  getWipeAfter,
  getWipeOnFailures,
  setWipeAfter,
  setWipeOnFailures,
} from '@/features/security/domain/lock';
import { sealEveryKey } from '@/features/settings/domain/key-store';
import {
  cancelReminder,
  scheduleReminder,
} from '@/features/security/domain/vault-reminder';
import {
  clampWindow,
  createVault,
  hoursLeft,
  lockVault,
  unlockVault,
  vaultExists,
  vaultExpiresAt,
  vaultWindow,
  wipeKeys,
} from '@/lib/secrets';
import { clampWipeAfter } from '@/features/security/domain/policy';

export const VaultPanel = () => {
  const { t } = useTranslation();
  const toast = useToast();
  const { prefs } = useNoticePrefs();

  const [exists, setExists] = useState(false);
  const [hours, setHours] = useState(0);
  const [days, setDays] = useState('7');
  const [attempts, setAttempts] = useState('10');
  const [wipeOn, setWipeOn] = useState(false);
  const [asking, setAsking] = useState(false);
  const [wiping, setWiping] = useState(false);

  const load = async () => {
    const [has, window, after, on, expiresAt] = await Promise.all([
      vaultExists(),
      vaultWindow(),
      getWipeAfter(),
      getWipeOnFailures(),
      vaultExpiresAt(),
    ]);

    setExists(has);
    setDays(String(window));
    setAttempts(String(after));
    setWipeOn(on);
    setHours(hoursLeft(expiresAt, new Date()));
  };

  useEffect(() => {
    const settle = async () => load();

    void settle();
  }, []);

  const open = async (secret: string) => {
    setAsking(false);

    const chosen = clampWindow(Number(days));
    const done = exists
      ? await unlockVault(secret)
      : (await createVault(secret, chosen), true);

    if (!done) {
      toast(t('security.keysLocked'), 'error');
      return;
    }

    await sealEveryKey();

    if (prefs.vaultExpiry.system) {
      await scheduleReminder(
        await vaultExpiresAt(),
        t('security.reminderTitle'),
        t('security.reminderBody'),
      );
    } else {
      await cancelReminder();
    }
    await load();
  };

  return (
    <View className="gap-3 border-t border-border pt-3">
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
            .then(load)
            .then(() => toast(t('security.wipeKeys'), 'success'));
        }}
      />

      <View className="flex-row items-center justify-between">
        <Text variant="label">{t('security.keyVault')}</Text>
        <Text variant="caption">
          {hours > 0
            ? t('security.keysUnlocked', { hours })
            : t('security.keysLocked')}
        </Text>
      </View>

      <View className="flex-row gap-2">
        <View className="flex-1">
          <Field
            label={t('apiKeys.days')}
            value={days}
            keyboardType="number-pad"
            onChangeText={setDays}
            onBlur={() => setDays(String(clampWindow(Number(days))))}
          />
        </View>

        <View className="flex-1">
          <Field
            label={t('apiKeys.attempts')}
            value={attempts}
            keyboardType="number-pad"
            onChangeText={setAttempts}
            onBlur={() => {
              const value = clampWipeAfter(Number(attempts));
              setAttempts(String(value));
              void setWipeAfter(value);
            }}
          />
        </View>
      </View>

      <ToggleRow
        label={t('apiKeys.eraseAfter')}
        value={wipeOn}
        onValueChange={(value) => {
          setWipeOn(value);
          void setWipeOnFailures(value);
        }}
      />

      <Stack gap="inline">
        <Button
          label={t('security.unlockKeys')}
          onPress={() => setAsking(true)}
        />

        {hours > 0 ? (
          <Button
            variant="outline"
            label={t('security.lockKeys')}
            onPress={() => void lockVault().then(cancelReminder).then(load)}
          />
        ) : null}

        <Button
          variant="destructive"
          label={t('security.wipeKeys')}
          onPress={() => setWiping(true)}
        />
      </Stack>
    </View>
  );
};
