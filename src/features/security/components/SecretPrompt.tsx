import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Stack } from '@/components/layout/Stack';

import { Overlay } from '@/components/overlays/Overlay';
import { OverlayTitle } from '@/components/overlays/OverlayTitle';
import { SecretField } from '@/components/fields/SecretField';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { verifySecret } from '../domain/lock';

interface Props {
  visible: boolean;
  title: string;
  hint?: string;
  confirmLabel: string;
  destructive?: boolean;
  onCancel: () => void;
  onConfirm: (secret: string) => void | Promise<void>;
}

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
    await onConfirm(secret);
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
      <Stack gap="field">
        <OverlayTitle>{title}</OverlayTitle>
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
      </Stack>
    </Overlay>
  );
};
