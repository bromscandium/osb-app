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
  secretMatches,
  setSecret,
  validateSecret,
  type SecretKind,
} from '@/features/security/domain/lock';

const LockScreen = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const toast = useToast();

  const { data: settings } = useQuery({
    queryKey: ['security', 'settings'],
    queryFn: getLockSettings,
  });

  const changing = settings?.hasSecret ?? false;

  const [kind, setKind] = useState<SecretKind>('pin');
  const [current, setCurrent] = useState('');
  const [secret, setSecretValue] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [share, setShare] = useState<number | null>(null);
  const [removing, setRemoving] = useState(false);

  const remove = async (entered: string) => {
    setRemoving(false);

    if (!(await secretMatches(entered))) {
      setError(t('security.errors.wrongCurrent'));
      return;
    }

    await clearSecret();
    await queryClient.invalidateQueries({ queryKey: ['security'] });

    toast(t('security.lockRemoved'), 'success');
    router.back();
  };

  const byFinger = changing && (settings?.biometricsEnabled ?? false);

  const problem = validateSecret(kind, secret);
  const ready =
    !problem &&
    secret === confirmation &&
    (!changing || byFinger || current.length > 0) &&
    share === null;

  const submit = async () => {
    setError(null);
    setShare(0);

    try {
      if (changing && byFinger) {
        const passed = await authenticate(t('security.changeReason'));

        if (!passed) {
          setShare(null);
          setError(t('security.errors.wrongCurrent'));
          return;
        }
      } else if (changing && !(await secretMatches(current, setShare))) {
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

  const forKind = (value: SecretKind) => ({
    keyboardType:
      value === 'pin' ? ('number-pad' as const) : ('default' as const),
    maxLength: value === 'pin' ? 12 : 64,
  });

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

        <SecretRules kind={kind} minimum={minimumLength(kind)} />

        <Section>
          <Stack gap="field">
            {changing && !byFinger ? (
              <SecretField
                label={t('security.enterCurrent')}
                revealLabel={t('security.reveal')}
                hideLabel={t('security.hide')}
                value={current}
                onChangeText={(value) => {
                  setCurrent(value);
                  setError(null);
                }}
                autoFocus
                keyboardType={
                  settings?.kind === 'pin' ? 'number-pad' : 'default'
                }
                maxLength={64}
              />
            ) : null}

            <SecretField
              label={t('security.enterNew')}
              revealLabel={t('security.reveal')}
              hideLabel={t('security.hide')}
              value={secret}
              onChangeText={(value) => {
                setSecretValue(value);
                setError(null);
              }}
              autoFocus={!changing}
              {...forKind(kind)}
            />

            <SecretField
              label={t('security.confirmNew')}
              revealLabel={t('security.reveal')}
              hideLabel={t('security.hide')}
              value={confirmation}
              onChangeText={(value) => {
                setConfirmation(value);
                setError(null);
              }}
              {...forKind(kind)}
            />

            {confirmation.length > 0 && secret !== confirmation ? (
              <Text variant="caption" tone="destructive">
                {t('security.errors.mismatch')}
              </Text>
            ) : null}

            {error ? (
              <Text variant="caption" tone="destructive">
                {error}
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
