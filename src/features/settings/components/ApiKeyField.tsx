import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { SecretField } from '@/components/fields/SecretField';
import { Stack } from '@/components/layout/Stack';
import { useToast } from '@/components/overlays/Toast';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { Card } from '@/components/ui/Card';
import { Icon } from '@/components/icons/Icon';
import { useTheme } from '@/lib/theme';
import type { KeySlot } from '@/features/settings/domain/api-keys';
import { canCheck, checkKey } from '@/features/settings/domain/key-checks';
import { readKey, writeApiKey } from '@/features/settings/domain/key-store';

interface Props {
  slot: KeySlot;
  bare?: boolean;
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

export const ApiKeyField = ({ slot, bare = false }: Props) => {
  const { t } = useTranslation();
  const toast = useToast();

  const [value, setValue] = useState('');
  const [saved, setSaved] = useState(false);
  const theme = useTheme();
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    const load = async () => {
      const state = await readKey(slot.id);

      setValue(state.kind === 'open' ? state.value : '');
      setSaved(state.kind === 'open');
    };

    void load();
  }, [slot.id]);

  const store = async () => {
    await writeApiKey(slot.id, value);
    setSaved(value.trim().length > 0);
  };

  const verify = async () => {
    setChecking(true);
    await store();

    try {
      const verdict = await checkKey(slot.id, value);
      toast(t(MESSAGE[verdict]), TONE[verdict]);
    } finally {
      setChecking(false);
    }
  };

  const row = (
    <View className="flex-row items-stretch gap-2">
      <View className="flex-1">
        <SecretField
          revealLabel={t('security.reveal')}
          hideLabel={t('security.hide')}
          value={value}
          onChangeText={setValue}
          onBlur={() => void store()}
          placeholder={t('apiKeys.keyPlaceholder')}
        />
      </View>

      {canCheck(slot.id) ? (
        <Button
          variant="outline"
          disabled={checking || value.trim().length === 0}
          label={t('apiKeys.check')}
          onPress={() => void verify()}
        />
      ) : null}
    </View>
  );

  if (bare) return row;

  return (
    <Card className="mb-4">
      <Stack gap="field">
        <View className="flex-row items-center gap-2">
          <Text variant="label" className="shrink">
            {slot.name}
          </Text>
          {saved ? (
            <Icon name="CircleCheck" size={16} color={theme.income} />
          ) : null}
        </View>
        {row}
      </Stack>
    </Card>
  );
};
