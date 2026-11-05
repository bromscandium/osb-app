import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import { Stack } from '@/components/layout/Stack';
import { Overlay } from '@/components/overlays/Overlay';
import { OverlayTitle } from '@/components/overlays/OverlayTitle';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import {
  chosenFolder,
  exportDestinations,
  type ExportDestination,
} from '@/features/data/domain/destination';
import { folderName } from '@/features/data/domain/folder-name';

interface Props {
  visible: boolean;
  onClose: () => void;
  onPick: (destination: ExportDestination) => void;
}

export const DestinationSheet = ({ visible, onClose, onPick }: Props) => {
  const { t } = useTranslation();

  const { data: folder } = useQuery({
    queryKey: ['data', 'exportFolder'],
    queryFn: chosenFolder,
  });

  return (
    <Overlay visible={visible} onClose={onClose}>
      <OverlayTitle>{t('data.exportDestination')}</OverlayTitle>

      <Stack gap="field">
        {exportDestinations.map((destination) => (
          <Button
            key={destination}
            variant={destination === 'folder' ? 'primary' : 'outline'}
            label={t(
              destination === 'folder' ? 'data.saveToFolder' : 'data.shareFile',
            )}
            onPress={() => onPick(destination)}
          />
        ))}

        {folder ? (
          <Text variant="caption">
            {t('data.folderChosen', { name: folderName(folder) })}
          </Text>
        ) : null}
      </Stack>
    </Overlay>
  );
};
