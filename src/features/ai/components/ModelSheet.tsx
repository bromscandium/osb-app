import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Press } from '@/components/ui/Press';
import { Field } from '@/components/fields/Field';
import { SecretField } from '@/components/fields/SecretField';
import { Stack } from '@/components/layout/Stack';
import { Overlay } from '@/components/overlays/Overlay';
import { OverlayTitle } from '@/components/overlays/OverlayTitle';
import { useToast } from '@/components/overlays/Toast';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { setVendorModel, vendorModel } from '@/features/ai/domain/choice';
import { checkKey } from '@/features/settings/domain/key-checks';
import { readKey, writeApiKey } from '@/features/settings/domain/key-store';
import type { AiVendor } from '@/lib/ai/types';

interface Props {
  vendor: AiVendor;
  visible: boolean;
  onClose: () => void;
  onSaved: () => void;
}

const VERDICT = {
  valid: ['apiKeys.keyValid', 'success'],
  invalid: ['apiKeys.keyInvalid', 'error'],
  unknown: ['apiKeys.keyUnknown', 'info'],
} as const;

const useStored = (vendor: AiVendor, visible: boolean) => {
  const [key, setKey] = useState('');
  const [model, setModel] = useState('');

  useEffect(() => {
    if (!visible) return;

    void readKey(vendor.keySlot).then((state) =>
      setKey(state.kind === 'open' ? state.value : ''),
    );
    void vendorModel(vendor.id).then((stored) =>
      setModel(stored ?? vendor.models[0] ?? ''),
    );
  }, [vendor, visible]);

  return { key, setKey, model, setModel };
};

export const ModelSheet = ({ vendor, visible, onClose, onSaved }: Props) => {
  const { t } = useTranslation();
  const toast = useToast();
  const { key, setKey, model, setModel } = useStored(vendor, visible);
  const [checking, setChecking] = useState(false);

  const store = async () => {
    await writeApiKey(vendor.keySlot, key);
    await setVendorModel(vendor.id, model || (vendor.models[0] ?? ''));
    onSaved();
  };

  const verify = async () => {
    setChecking(true);

    try {
      const [message, tone] = VERDICT[await checkKey(vendor.keySlot, key)];
      toast(t(message), tone);
    } finally {
      setChecking(false);
    }
  };

  return (
    <Overlay visible={visible} onClose={onClose}>
      <OverlayTitle>{vendor.displayName}</OverlayTitle>

      <Stack gap="field">
        <SecretField
          revealLabel={t('security.reveal')}
          hideLabel={t('security.hide')}
          value={key}
          onChangeText={setKey}
          placeholder={t('apiKeys.keyPlaceholder')}
        />

        <Field
          quiet
          label={t('ai.model')}
          value={model}
          autoCapitalize="none"
          autoCorrect={false}
          onChangeText={setModel}
        />

        <View className="gap-2 py-1">
          {vendor.models.map((name) => (
            <Press
              key={name}
              accessibilityRole="text"
              hitSlop={6}
              onPress={() => setModel(name)}
            >
              <Text tone={name === model ? 'primary' : 'muted'}>{name}</Text>
            </Press>
          ))}
        </View>

        <View className="flex-row gap-2">
          <View className="flex-1">
            <Button
              variant="outline"
              label={t('apiKeys.check')}
              disabled={checking || key.trim().length === 0}
              onPress={() => void verify()}
            />
          </View>
          <View className="flex-1">
            <Button
              label={t('common.save')}
              onPress={() => void store().then(onClose)}
            />
          </View>
        </View>
      </Stack>
    </Overlay>
  );
};
