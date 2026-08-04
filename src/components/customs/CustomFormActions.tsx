import { View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { LAYOUT } from '@/lib/spacing';

interface Props {
  submitLabel: string;
  onSubmit: () => void;
  error?: string;
  archived?: boolean;
  archiveLabel?: string;
  restoreLabel?: string;
  deleteLabel?: string;
  onArchive?: () => void;
  onRestore?: () => void;
  onDelete?: () => void;
}

/**
 * The footer of every form and every editor dialog: the error, the save, and
 * whichever of archive, restore or delete the thing supports. Four dialogs
 * hand-rolled this because it had no delete case, and they drifted.
 */
export const CustomFormActions = ({
  submitLabel,
  onSubmit,
  error,
  archived = false,
  archiveLabel,
  restoreLabel,
  deleteLabel,
  onArchive,
  onRestore,
  onDelete,
}: Props) => (
  <View className={LAYOUT.fieldGap}>
    {error ? (
      <Text variant="caption" tone="destructive">
        {error}
      </Text>
    ) : null}

    <Button label={submitLabel} onPress={onSubmit} />

    {archived && restoreLabel && onRestore ? (
      <Button variant="outline" label={restoreLabel} onPress={onRestore} />
    ) : null}

    {!archived && archiveLabel && onArchive ? (
      <Button variant="destructive" label={archiveLabel} onPress={onArchive} />
    ) : null}

    {!archived && deleteLabel && onDelete ? (
      <Button variant="destructive" label={deleteLabel} onPress={onDelete} />
    ) : null}
  </View>
);
