import { useTranslation } from 'react-i18next';

import { CustomConfirm } from '@/components/customs/CustomConfirm';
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

/**
 * Asks the secret when the app has one and merely confirms when it does not,
 * so every irreversible action is guarded the same way.
 */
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
    <CustomConfirm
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
