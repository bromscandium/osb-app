import { View } from 'react-native';

import { Button } from '@/components/ui/button';
import { LAYOUT } from '@/lib/spacing';

interface Props {
  submitLabel: string;
  onSubmit: () => void;
  destructiveLabel?: string;
  onDestructive?: () => void;
}

export const CustomFormActions = ({
  submitLabel,
  onSubmit,
  destructiveLabel,
  onDestructive,
}: Props) => (
  <View className={LAYOUT.fieldGap}>
    <Button label={submitLabel} onPress={onSubmit} />

    {destructiveLabel && onDestructive ? (
      <Button
        variant="destructive"
        label={destructiveLabel}
        onPress={onDestructive}
      />
    ) : null}
  </View>
);
