import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import { Stack } from '@/components/layout/Stack';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import {
  chooseFolder,
  chosenFolder,
  forgetFolder,
} from '@/features/data/domain/destination';
import { folderName } from '@/features/data/domain/folder-name';

export const FOLDER_KEY = ['data', 'exportFolder'];

const KEY = FOLDER_KEY;

export const FolderSection = () => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const { data: folder } = useQuery({ queryKey: KEY, queryFn: chosenFolder });

  const refresh = () => queryClient.invalidateQueries({ queryKey: KEY });

  return (
    <Stack gap="field">
      {folder ? (
        <Text variant="label">
          {t('data.folderChosen', { name: folderName(folder) })}
        </Text>
      ) : null}

      <Button
        variant="primary"
        label={t(folder ? 'data.folderChange' : 'data.folderChoose')}
        onPress={() => void chooseFolder().then(refresh)}
      />

      {folder ? (
        <Button
          variant="destructive"
          label={t('data.folderForget')}
          onPress={() => void forgetFolder().then(refresh)}
        />
      ) : null}
    </Stack>
  );
};
