import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { OptionList } from '@/components/choice/OptionList';
import { SecretField } from '@/components/fields/SecretField';
import { Screen } from '@/components/layout/Screen';
import { Stack } from '@/components/layout/Stack';
import { useToast } from '@/components/overlays/Toast';
import { Section } from '@/components/rows/Section';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { LAYOUT } from '@/config/spacing';
import {
  MIN_PASSPHRASE,
  validatePassphrase,
} from '@/features/data/domain/backup-crypto';
import {
  forgetPassword,
  heldPassword,
  holdPassword,
} from '@/features/data/domain/backup-password';
import { sealsBackups, setSealsBackups } from '@/features/data/domain/sealing';
import { SecretPrompt } from '@/features/security/components/SecretPrompt';
import { SecretRules } from '@/features/security/components/SecretRules';
import {
  secretKinds,
  type SecretKind,
} from '@/features/security/domain/policy';
import { passwordFormReady } from '@/features/security/domain/secret-form';

const holdsPassword = async (): Promise<boolean> =>
  (await sealsBackups()) && (await heldPassword()) !== null;

const PasswordScreen = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const toast = useToast();
  const queryClient = useQueryClient();

  const { data: changing = false } = useQuery({
    queryKey: ['password'],
    queryFn: holdsPassword,
  });

  const [kind, setKind] = useState<SecretKind>('password');
  const [current, setCurrent] = useState('');
  const [secret, setSecret] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState(false);

  const ready = passwordFormReady({
    valid: validatePassphrase(secret, confirmation) === null,
    kind,
    secret,
    changing,
    current,
    busy,
  });

  const finish = async (message: string) => {
    await queryClient.invalidateQueries({ queryKey: ['backup'] });
    await queryClient.invalidateQueries({ queryKey: ['password'] });
    toast(message, 'success');
    router.back();
  };

  const refuse = () => {
    setBusy(false);
    toast(t('security.errors.wrongCurrent'), 'error');
  };

  const submit = async () => {
    setBusy(true);

    if (changing && current !== (await heldPassword())) return refuse();

    await holdPassword(secret);
    await setSealsBackups(true);

    await finish(t('security.secretSaved'));
  };

  const remove = async (entered: string) => {
    setRemoving(false);
    setBusy(true);

    if (entered !== (await heldPassword())) return refuse();

    await setSealsBackups(false);
    await forgetPassword();

    await finish(t('security.lockRemoved'));
  };

  const keyboard = kind === 'pin' ? 'number-pad' : 'default';

  return (
    <Screen back title={t('security.backupEncryption')}>
      <SecretPrompt
        visible={removing}
        title={t('security.removeTitle')}
        confirmLabel={t('security.remove')}
        destructive
        onCancel={() => setRemoving(false)}
        onConfirm={(entered) => void remove(entered)}
      />

      <View className={`flex-1 ${LAYOUT.sectionGap} ${LAYOUT.screenX}`}>
        <Section title={t('security.method')}>
          <OptionList
            selected={kind}
            onSelect={(value) => {
              setKind(value);
              setSecret('');
              setConfirmation('');
            }}
            options={secretKinds.map((value) => ({
              value,
              label: t(`security.methods.${value}`),
            }))}
          />
        </Section>

        <SecretRules kind={kind} minimum={MIN_PASSPHRASE} />

        <Section>
          <Stack gap="field">
            {changing ? (
              <SecretField
                label={t('security.enterCurrent')}
                revealLabel={t('security.reveal')}
                hideLabel={t('security.hide')}
                value={current}
                onChangeText={setCurrent}
                autoFocus
                maxLength={64}
              />
            ) : null}

            <SecretField
              label={t('security.enterNew')}
              revealLabel={t('security.reveal')}
              hideLabel={t('security.hide')}
              value={secret}
              onChangeText={setSecret}
              autoFocus={!changing}
              keyboardType={keyboard}
              maxLength={64}
            />

            <SecretField
              label={t('security.confirmNew')}
              revealLabel={t('security.reveal')}
              hideLabel={t('security.hide')}
              value={confirmation}
              onChangeText={setConfirmation}
              keyboardType={keyboard}
              maxLength={64}
            />

            {secret.length > 0 && secret.length < MIN_PASSPHRASE ? (
              <Text variant="caption" tone="destructive">
                {t('security.errors.tooShort', { count: MIN_PASSPHRASE })}
              </Text>
            ) : null}

            {confirmation.length > 0 && secret !== confirmation ? (
              <Text variant="caption" tone="destructive">
                {t('security.errors.mismatch')}
              </Text>
            ) : null}
          </Stack>
        </Section>

        <Stack gap="inline">
          <Button
            label={t('common.save')}
            disabled={!ready}
            onPress={() => void submit()}
          />

          {changing ? (
            <Button
              variant="destructive"
              label={t('security.remove')}
              disabled={busy}
              onPress={() => setRemoving(true)}
            />
          ) : null}
        </Stack>
      </View>
    </Screen>
  );
};

export default PasswordScreen;
