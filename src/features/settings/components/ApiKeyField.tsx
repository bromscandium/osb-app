import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import * as Linking from 'expo-linking';

import { SecretField } from '@/components/fields/SecretField';
import { Stack } from '@/components/layout/Stack';
import { Text } from '@/components/ui/Text';
import type { KeySlot } from '@/features/settings/domain/api-keys';
import { readSecret, writeSecret } from '@/features/settings/domain/secrets';

interface Props {
  slot: KeySlot;
}

export const ApiKeyField = ({ slot }: Props) => {
  const { t } = useTranslation();
  const [value, setValue] = useState('');

  useEffect(() => {
    void readSecret(slot.id).then((stored) => setValue(stored ?? ''));
  }, [slot.id]);

  return (
    <Stack gap="inline">
      <View className="flex-row items-center justify-between">
        <Text variant="label">{slot.name}</Text>
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={slot.url}
          onPress={() => void Linking.openURL(slot.url)}
          className="active:opacity-70"
        >
          <Text variant="caption" tone="primary">
            {t('settings.apiKeysGet')}
          </Text>
        </Pressable>
      </View>

      <SecretField
        revealLabel={t('security.reveal')}
        hideLabel={t('security.hide')}
        value={value}
        onChangeText={setValue}
        onBlur={() => void writeSecret(slot.id, value)}
        placeholder={slot.name}
      />

      <Text variant="caption">{t(slot.hintKey)}</Text>
    </Stack>
  );
};
