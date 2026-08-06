import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Stack } from '@/components/layout/Stack';
import { SecretField } from '@/components/fields/SecretField';
import { useToast } from '@/components/overlays/Toast';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import {
  fetchMetalRates,
  readMetalsKey,
  writeMetalsKey,
} from '@/features/rates/domain/metals';

interface Props {
  baseCurrency: string;
}

export const MetalsKeyField = ({ baseCurrency }: Props) => {
  const { t } = useTranslation();
  const toast = useToast();

  const [key, setKey] = useState('');
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    void readMetalsKey().then((stored) => setKey(stored ?? ''));
  }, []);

  const check = async () => {
    setChecking(true);
    await writeMetalsKey(key);

    try {
      const rates = await fetchMetalRates(baseCurrency);
      const works = Object.keys(rates).length > 0;

      toast(
        works ? t('currency.metalsKeyValid') : t('currency.metalsKeyInvalid'),
        works ? 'success' : 'error',
      );
    } catch {
      toast(t('currency.metalsKeyInvalid'), 'error');
    } finally {
      setChecking(false);
    }
  };

  return (
    <Stack gap="inline">
      <Text variant="caption">{t('currency.metalsKeyHint')}</Text>

      <SecretField
        revealLabel={t('security.reveal')}
        hideLabel={t('security.hide')}
        value={key}
        onChangeText={setKey}
        onBlur={() => void writeMetalsKey(key)}
        placeholder={t('currency.metalsKey')}
      />

      <Button
        variant="outline"
        disabled={checking || key.trim().length === 0}
        label={t('currency.metalsCheck')}
        onPress={() => void check()}
      />
    </Stack>
  );
};
