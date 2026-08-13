import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { SecretField } from '@/components/fields/SecretField';
import { Stack } from '@/components/layout/Stack';
import { useToast } from '@/components/overlays/Toast';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import type { KeySlot } from '@/features/settings/domain/api-keys';
import { canCheck, checkKey } from '@/features/settings/domain/key-checks';
import { readApiKey, writeApiKey } from '@/features/settings/domain/key-store';

interface Props {
  slot: KeySlot;
}

const TONE = {
  valid: 'success',
  invalid: 'error',
  unknown: 'info',
} as const;

const MESSAGE = {
  valid: 'apiKeys.keyValid',
  invalid: 'apiKeys.keyInvalid',
  unknown: 'apiKeys.keyUnknown',
} as const;

export const ApiKeyField = ({ slot }: Props) => {
  const { t } = useTranslation();
  const toast = useToast();

  const [value, setValue] = useState('');
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    void readApiKey(slot.id).then((stored) => setValue(stored ?? ''));
  }, [slot.id]);

  const verify = async () => {
    setChecking(true);
    await writeApiKey(slot.id, value);

    try {
      const verdict = await checkKey(slot.id, value);
      toast(t(MESSAGE[verdict]), TONE[verdict]);
    } finally {
      setChecking(false);
    }
  };

  return (
    <Stack gap="inline">
      <Text variant="label">{slot.name}</Text>

      <SecretField
        revealLabel={t('security.reveal')}
        hideLabel={t('security.hide')}
        value={value}
        onChangeText={setValue}
        onBlur={() => void writeApiKey(slot.id, value)}
        placeholder={slot.name}
      />

      <Text variant="caption">{t(slot.hintKey)}</Text>

      {canCheck(slot.id) ? (
        <Button
          variant="outline"
          disabled={checking || value.trim().length === 0}
          label={t('apiKeys.check')}
          onPress={() => void verify()}
        />
      ) : null}
    </Stack>
  );
};
