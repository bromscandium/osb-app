import { View } from 'react-native';

import { Button } from '@/components/ui/button';
import { LAYOUT } from '@/lib/spacing';

interface Props {
  submitLabel: string;
  onSubmit: () => void;
  archived?: boolean;
  archiveLabel?: string;
  restoreLabel?: string;
  onArchive?: () => void;
  onRestore?: () => void;
}

export const CustomFormActions = ({
  submitLabel,
  onSubmit,
  archived = false,
  archiveLabel,
  restoreLabel,
  onArchive,
  onRestore,
}: Props) => (
  <View className={LAYOUT.fieldGap}>
    <Button label={submitLabel} onPress={onSubmit} />

    {archived && restoreLabel && onRestore ? (
      <Button variant="outline" label={restoreLabel} onPress={onRestore} />
    ) : null}

    {!archived && archiveLabel && onArchive ? (
      <Button variant="destructive" label={archiveLabel} onPress={onArchive} />
    ) : null}
  </View>
);
