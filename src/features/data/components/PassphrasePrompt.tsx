import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { SecretField } from '@/components/fields/SecretField';
import { Stack } from '@/components/layout/Stack';
import { Overlay } from '@/components/overlays/Overlay';
import { OverlayTitle } from '@/components/overlays/OverlayTitle';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import {
  MIN_PASSPHRASE,
  validatePassphrase,
} from '@/features/data/domain/backup-crypto';

interface Props {
  visible: boolean;
  confirming: boolean;
  onCancel: () => void;
  onConfirm: (passphrase: string) => void | Promise<void>;
}

export const PassphrasePrompt = ({
  visible,
  confirming,
  onCancel,
  onConfirm,
}: Props) => {
  const { t } = useTranslation();

  const [passphrase, setPassphrase] = useState('');
  const [confirmation, setConfirmation] = useState('');

  const problem = validatePassphrase(
    passphrase,
    confirming ? confirmation : undefined,
  );

  const forget = () => {
    setPassphrase('');
    setConfirmation('');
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
        <OverlayTitle>{t('backup.passphrase')}</OverlayTitle>
        <Text variant="caption">
          {t('backup.passphraseHint', { count: MIN_PASSPHRASE })}
        </Text>

        <SecretField
          revealLabel={t('security.reveal')}
          hideLabel={t('security.hide')}
          value={passphrase}
          onChangeText={setPassphrase}
          placeholder={t('backup.passphrase')}
          autoFocus
          maxLength={128}
        />

        {confirming ? (
          <SecretField
            revealLabel={t('security.reveal')}
            hideLabel={t('security.hide')}
            value={confirmation}
            onChangeText={setConfirmation}
            placeholder={t('backup.passphraseAgain')}
            maxLength={128}
          />
        ) : null}

        {problem === 'mismatch' && confirmation.length > 0 ? (
          <Text variant="caption" tone="destructive">
            {t('security.errors.mismatch')}
          </Text>
        ) : null}

        {confirming ? (
          <Text variant="caption" tone="destructive">
            {t('backup.passphraseWarning')}
          </Text>
        ) : null}

        <Button
          label={t('common.confirm')}
          disabled={problem !== null}
          onPress={() => {
            const chosen = passphrase;
            forget();
            void onConfirm(chosen);
          }}
        />

        <Button
          variant="ghost"
          label={t('common.cancel')}
          onPress={() => {
            forget();
            onCancel();
          }}
        />
      </Stack>
    </Overlay>
  );
};
