import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Field } from '@/components/fields/Field';
import { useToast } from '@/components/overlays/Toast';
import { Button } from '@/components/ui/Button';
import { readKey, writeApiKey } from '@/features/settings/domain/key-store';
import { useFormattingStore } from '@/store/formatting';
import { fetchOwnRates, OWN_SOURCE_SLOT } from '../domain/rate-source';

export const OwnRateField = () => {
  const { t } = useTranslation();
  const toast = useToast();
  const base = useFormattingStore((state) => state.baseCurrency);
  const [template, setTemplate] = useState('');
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    void readKey(OWN_SOURCE_SLOT).then((state) =>
      setTemplate(state.kind === 'open' ? state.value : ''),
    );
  }, []);

  const check = async () => {
    setChecking(true);
    await writeApiKey(OWN_SOURCE_SLOT, template);

    try {
      const rates = await fetchOwnRates(template, base);
      toast(
        t('rates.ownFound', { count: Object.keys(rates).length }),
        'success',
      );
    } catch {
      toast(t('rates.ownInvalid'), 'error');
    } finally {
      setChecking(false);
    }
  };

  return (
    <View className="flex-row items-stretch gap-2">
      <View className="flex-1">
        <Field
          quiet
          label={t('rates.ownSource')}
          value={template}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          onChangeText={setTemplate}
          onBlur={() => void writeApiKey(OWN_SOURCE_SLOT, template)}
        />
      </View>
      <Button
        variant="outline"
        label={t('apiKeys.check')}
        disabled={checking || template.trim().length === 0}
        onPress={() => void check()}
      />
    </View>
  );
};
