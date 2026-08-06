import { View } from 'react-native';

import { Overlay } from '@/components/overlays/Overlay';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { LAYOUT } from '@/config/spacing';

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
    <View className={LAYOUT.fieldGap}>
      <Text variant="heading">{title}</Text>
      {hint ? <Text variant="caption">{hint}</Text> : null}

      <Button
        variant={destructive ? 'destructive' : 'primary'}
        label={confirmLabel}
        onPress={() => void onConfirm()}
      />
      <Button variant="ghost" label={cancelLabel} onPress={onCancel} />
    </View>
  </Overlay>
);
