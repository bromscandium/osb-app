import { Stack } from '@/components/layout/Stack';

import { Overlay } from '@/components/overlays/Overlay';
import { OverlayTitle } from '@/components/overlays/OverlayTitle';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';

interface Props {
  visible: boolean;
  title: string;
  hint?: string;
  confirmLabel: string;
  cancelLabel: string;
  destructive?: boolean;
  onCancel: () => void;
  onConfirm: () => void | Promise<void>;
}

export const Confirm = ({
  visible,
  title,
  hint,
  confirmLabel,
  cancelLabel,
  destructive = false,
  onCancel,
  onConfirm,
}: Props) => (
  <Overlay visible={visible} onClose={onCancel}>
    <Stack gap="field">
      <OverlayTitle>{title}</OverlayTitle>
      {hint ? <Text variant="caption">{hint}</Text> : null}

      <Button
        variant={destructive ? 'destructive' : 'primary'}
        label={confirmLabel}
        onPress={() => void onConfirm()}
      />
      <Button variant="outline" label={cancelLabel} onPress={onCancel} />
    </Stack>
  </Overlay>
);
