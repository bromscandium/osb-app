import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Stack } from '@/components/layout/Stack';

import { OptionList } from '@/components/choice/OptionList';
import { useToast } from '@/components/overlays/Toast';
import { Screen } from '@/components/layout/Screen';
import { Button } from '@/components/ui/Button';
import { SecretField } from '@/components/fields/SecretField';
import { Section } from '@/components/rows/Section';
import { SecretPrompt } from '@/features/security/components/SecretPrompt';
import { SecretRules } from '@/features/security/components/SecretRules';
import { Text } from '@/components/ui/Text';
import { LAYOUT } from '@/config/spacing';
import {
  clearSecret,
  getLockSettings,
  minimumLength,
  authenticate,
  secretKinds,
  verifySecret,
  setSecret,
  validateSecret,
  type SecretKind,
} from '@/features/security/domain/lock';
import {
  lockFormReady,
  lockMode,
  pinKeyboard,
} from '@/features/security/domain/secret-form';

const FormErrors = ({
  mismatch,
  error,
}: {
  mismatch: boolean;
  error: string | null;
}) => {
  const { t } = useTranslation();

  return (
    <>
      {mismatch ? (
        <Text variant="caption" tone="destructive">
          {t('security.errors.mismatch')}
        </Text>
      ) : null}

      {error ? (
        <Text variant="caption" tone="destructive">
          {error}
        </Text>
      ) : null}
    </>
  );
};

const LockScreen = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const toast = useToast();

  const { data: settings } = useQuery({
    queryKey: ['security', 'settings'],
    queryFn: getLockSettings,
  });

  const { changing, byFinger, currentKeyboard } = lockMode(settings);

  const [kind, setKind] = useState<SecretKind>('pin');
  const [current, setCurrent] = useState('');
  const [secret, setSecretValue] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [share, setShare] = useState<number | null>(null);
  const [removing, setRemoving] = useState(false);

  const remove = async (entered: string) => {
    setRemoving(false);

    if (!(await verifySecret(entered))) {
      setError(t('security.errors.wrongCurrent'));
      return;
    }

    await clearSecret();
    await queryClient.invalidateQueries({ queryKey: ['security'] });

    toast(t('security.lockRemoved'), 'success');
    router.back();
  };

  const problem = validateSecret(kind, secret);
  const ready = lockFormReady({
    problem,
    secret,
    confirmation,
    changing,
    byFinger,
    current,
    share,
  });

  const provesCurrent = async (): Promise<boolean> => {
    if (!changing) return true;
    if (byFinger) return authenticate(t('security.changeReason'));
    return verifySecret(current, setShare);
  };

  const submit = async () => {
    setError(null);
    setShare(0);

    try {
      if (!(await provesCurrent())) {
        setShare(null);
        setError(t('security.errors.wrongCurrent'));
        return;
      }

      await setSecret(kind, secret, setShare);
      await queryClient.invalidateQueries({ queryKey: ['security'] });

      setShare(null);
      toast(t('security.secretSaved'), 'success');
      router.back();
    } catch {
      setShare(null);
      setError(t('security.errors.wrongCurrent'));
    }
  };

  return (
    <Screen
      back
      title={t(changing ? 'security.changeSecret' : 'security.setUpTitle')}
    >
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
              setSecretValue('');
              setConfirmation('');
              setError(null);
            }}
            options={secretKinds.map((value) => ({
              value,
              label: t(`security.methods.${value}`),
            }))}
          />
        </Section>

        <Section>
          <Stack gap="field">
            {changing && !byFinger ? (
              <SecretField
                placeholder={t('security.enterCurrent')}
                revealLabel={t('security.reveal')}
                hideLabel={t('security.hide')}
                value={current}
                onChangeText={(value) => {
                  setCurrent(value);
                  setError(null);
                }}
                autoFocus
                keyboardType={currentKeyboard}
                maxLength={64}
              />
            ) : null}

            <SecretField
              placeholder={t('security.enterNew')}
              revealLabel={t('security.reveal')}
              hideLabel={t('security.hide')}
              value={secret}
              onChangeText={(value) => {
                setSecretValue(value);
                setError(null);
              }}
              autoFocus={!changing}
              {...pinKeyboard(kind)}
            />

            <SecretField
              placeholder={t('security.confirmNew')}
              revealLabel={t('security.reveal')}
              hideLabel={t('security.hide')}
              value={confirmation}
              onChangeText={(value) => {
                setConfirmation(value);
                setError(null);
              }}
              {...pinKeyboard(kind)}
            />

            <SecretRules
              kind={kind}
              minimum={minimumLength(kind)}
              secret={secret}
            />

            <FormErrors
              mismatch={confirmation.length > 0 && secret !== confirmation}
              error={error}
            />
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
              disabled={share !== null}
              onPress={() => setRemoving(true)}
            />
          ) : null}
        </Stack>
      </View>
    </Screen>
  );
};

export default LockScreen;
