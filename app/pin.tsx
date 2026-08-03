import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { CustomOptionList } from '@/components/customs/CustomOptionList';
import { Screen } from '@/components/layout/screen';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import {
  minimumLength,
  secretKinds,
  setSecret,
  validateSecret,
  type SecretKind,
} from '@/features/security/lock';

const PinSetupScreen = () => {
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
    <Screen title={t('security.setUpTitle')} edges={{ top: true }}>
      <View className="gap-4 px-4">
        <Card>
          <Text variant="label" tone="muted">
            {t('security.method')}
          </Text>
          <CustomOptionList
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
        </Card>

        <Card>
          <View className="gap-3">
            <View className="gap-1">
              <Text variant="label">{t('security.enterNew')}</Text>
              <Input
                value={secret}
                onChangeText={(value) => {
                  setSecretValue(value);
                  setError(null);
                }}
                secureTextEntry
                autoFocus
                keyboardType={kind === 'pin' ? 'number-pad' : 'default'}
                maxLength={kind === 'pin' ? 12 : 64}
              />
            </View>

            <View className="gap-1">
              <Text variant="label">{t('security.confirmNew')}</Text>
              <Input
                value={confirmation}
                onChangeText={(value) => {
                  setConfirmation(value);
                  setError(null);
                }}
                secureTextEntry
                keyboardType={kind === 'pin' ? 'number-pad' : 'default'}
                maxLength={kind === 'pin' ? 12 : 64}
              />
            </View>

            {error ? (
              <Text variant="caption" tone="destructive">
                {error}
              </Text>
            ) : null}
          </View>
        </Card>

        <View className="gap-2">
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
        </View>
      </View>
    </Screen>
  );
};

export default PinSetupScreen;
