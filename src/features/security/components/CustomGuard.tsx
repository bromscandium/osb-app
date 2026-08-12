import { useTranslation } from 'react-i18next';

import { Confirm } from '@/components/overlays/Confirm';
import { SecretPrompt } from './SecretPrompt';

interface Props {
  visible: boolean;
  locked: boolean;
  title: string;
  hint?: string;
  confirmLabel: string;
  destructive?: boolean;
  onCancel: () => void;
  onConfirm: () => void | Promise<void>;
}

export const CustomGuard = ({
  visible,
  locked,
  title,
  hint,
  confirmLabel,
  destructive = false,
  onCancel,
  onConfirm,
}: Props) => {
  const { t } = useTranslation();

  if (locked) {
    return (
      <SecretPrompt
        visible={visible}
        title={title}
        hint={hint}
        confirmLabel={confirmLabel}
        destructive={destructive}
        onCancel={onCancel}
        onConfirm={onConfirm}
      />
    );
  }

  return (
    <Confirm
      visible={visible}
      title={title}
      hint={hint}
      confirmLabel={confirmLabel}
      cancelLabel={t('common.cancel')}
      destructive={destructive}
      onCancel={onCancel}
      onConfirm={onConfirm}
    />
  );
};
