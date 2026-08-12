import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Stack } from '@/components/layout/Stack';

import { OptionList } from '@/components/choice/OptionList';
import { Screen } from '@/components/layout/Screen';
import { Button } from '@/components/ui/Button';
import { SecretField } from '@/components/fields/SecretField';
import { Section } from '@/components/rows/Section';
import { Text } from '@/components/ui/Text';
import { LAYOUT } from '@/config/spacing';
import {
  minimumLength,
  secretKinds,
  setSecret,
  validateSecret,
  type SecretKind,
} from '@/features/security/domain/lock';

const LockScreen = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();

  const [kind, setKind] = useState<SecretKind>('pin');
  const [secret, setSecretValue] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    const problem = validateSecret(kind, secret);
    if (problem) {
      setError(
        t(`security.errors.${problem}`, {
          count: minimumLength(kind),
        }),
      );
      return;
    }

    if (secret !== confirmation) {
      setError(t('security.errors.mismatch'));
      return;
    }

    await setSecret(kind, secret);
    await queryClient.invalidateQueries({ queryKey: ['security'] });
    router.back();
  };

  return (
    <Screen back title={t('security.setUpTitle')}>
      <View className={`${LAYOUT.sectionGap} ${LAYOUT.screenX}`}>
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
              hint: t(`security.methodHints.${value}`, {
                count: minimumLength(value),
              }),
            }))}
          />
        </Section>

        <Section>
          <Stack gap="field">
            <SecretField
              label={t('security.enterNew')}
              revealLabel={t('security.reveal')}
              hideLabel={t('security.hide')}
              value={secret}
              onChangeText={(value) => {
                setSecretValue(value);
                setError(null);
              }}
              autoFocus
              keyboardType={kind === 'pin' ? 'number-pad' : 'default'}
              maxLength={kind === 'pin' ? 12 : 64}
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
              keyboardType={kind === 'pin' ? 'number-pad' : 'default'}
              maxLength={kind === 'pin' ? 12 : 64}
            />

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
            disabled={secret.length === 0 || confirmation.length === 0}
            onPress={() => void submit()}
          />
          <Button
            variant="ghost"
            label={t('common.cancel')}
            onPress={() => router.back()}
          />
        </Stack>
      </View>
    </Screen>
  );
};

export default LockScreen;
