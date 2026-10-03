import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Stack } from '@/components/layout/Stack';

import { Overlay } from '@/components/overlays/Overlay';
import { OverlayTitle } from '@/components/overlays/OverlayTitle';
import { SecretField } from '@/components/fields/SecretField';
import { useToast } from '@/components/overlays/Toast';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { getLockSettings, verifySecret } from '../domain/lock';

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
  const toast = useToast();

  const { data: settings } = useQuery({
    queryKey: ['security', 'settings'],
    queryFn: getLockSettings,
  });

  const [secret, setSecret] = useState('');
  const [checking, setChecking] = useState(false);

  const numeric = settings?.kind === 'pin';

  const forget = () => {
    setSecret('');
    setChecking(false);
  };

  const submit = async () => {
    setChecking(true);
    toast(t('security.checking'), 'info');

    const accepted = await verifySecret(secret);
    setChecking(false);

    if (!accepted) {
      setSecret('');
      toast(t('security.wrongSecret'), 'error');
      return;
    }

    const chosen = secret;
    forget();
    await onConfirm(chosen);
  };

  return (
    <Overlay
      visible={visible}
      onClose={() => {
        forget();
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
          onChangeText={setSecret}
          placeholder={
            numeric ? t('security.methods.pin') : t('security.enterSecret')
          }
          keyboardType={numeric ? 'number-pad' : 'default'}
          maxLength={numeric ? 20 : 64}
          autoFocus
        />

        <Button
          variant={destructive ? 'destructive' : 'primary'}
          label={confirmLabel}
          disabled={checking || secret.length === 0}
          onPress={() => void submit()}
        />

        <Button
          variant="outline"
          label={t('common.cancel')}
          disabled={checking}
          onPress={() => {
            forget();
            onCancel();
          }}
        />
      </Stack>
    </Overlay>
  );
};
