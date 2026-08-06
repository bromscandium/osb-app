import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Overlay } from '@/components/overlays/Overlay';
import { SecretField } from '@/components/fields/SecretField';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { LAYOUT } from '@/config/spacing';
import { verifySecret } from '../domain/lock';

interface Props {
  visible: boolean;
  title: string;
  hint?: string;
  confirmLabel: string;
  destructive?: boolean;
  onCancel: () => void;
  onConfirm: () => void | Promise<void>;
}

/**
 * Asks for the secret itself, never biometrics: a face unlocked by anyone
 * standing over you is not a confirmation that you meant to do this.
 */
export const SecretPrompt = ({
  visible,
  title,
  hint,
  confirmLabel,
  destructive = false,
  onCancel,
  onConfirm,
}: Props) => {
  const { t } = useTranslation();

  const [secret, setSecret] = useState('');
  const [error, setError] = useState(false);

  const submit = async () => {
    if (!(await verifySecret(secret))) {
      setError(true);
      return;
    }

    setSecret('');
    setError(false);
    await onConfirm();
  };

  return (
    <Overlay
      visible={visible}
      onClose={() => {
        setSecret('');
        setError(false);
        onCancel();
      }}
    >
      <View className={LAYOUT.fieldGap}>
        <Text variant="heading">{title}</Text>
        {hint ? <Text variant="caption">{hint}</Text> : null}

        <SecretField
          revealLabel={t('security.reveal')}
          hideLabel={t('security.hide')}
          value={secret}
          onChangeText={(value) => {
            setSecret(value);
            setError(false);
          }}
          placeholder={t('security.enterSecret')}
          autoFocus
        />

        {error ? (
          <Text variant="caption" tone="destructive">
            {t('security.wrongSecret')}
          </Text>
        ) : null}

        <Button
          variant={destructive ? 'destructive' : 'primary'}
          label={confirmLabel}
          onPress={() => void submit()}
        />
      </View>
    </Overlay>
  );
};
