import { Stack } from '@/components/layout/Stack';

import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';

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

const ArchiveAction = ({
  archived,
  archiveLabel,
  restoreLabel,
  onArchive,
  onRestore,
}: Pick<Props, 'archiveLabel' | 'restoreLabel' | 'onArchive' | 'onRestore'> & {
  archived: boolean;
}) => {
  if (archived) {
    return restoreLabel && onRestore ? (
      <Button variant="outline" label={restoreLabel} onPress={onRestore} />
    ) : null;
  }

  return archiveLabel && onArchive ? (
    <Button variant="destructive" label={archiveLabel} onPress={onArchive} />
  ) : null;
};

export const FormActions = ({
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
  <Stack gap="field">
    {error ? (
      <Text variant="caption" tone="destructive">
        {error}
      </Text>
    ) : null}

    <Button label={submitLabel} onPress={onSubmit} />

    <ArchiveAction
      archived={archived}
      archiveLabel={archiveLabel}
      restoreLabel={restoreLabel}
      onArchive={onArchive}
      onRestore={onRestore}
    />

    {deleteLabel && onDelete ? (
      <Button variant="destructive" label={deleteLabel} onPress={onDelete} />
    ) : null}
  </Stack>
);
