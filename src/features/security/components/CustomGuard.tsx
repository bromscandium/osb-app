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
      destructive={destructive}
      onCancel={onCancel}
      onConfirm={onConfirm}
    />
  );
};
