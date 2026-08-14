import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import { Stack } from '@/components/layout/Stack';
import { Section } from '@/components/rows/Section';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import {
  chooseFolder,
  chosenFolder,
  forgetFolder,
} from '@/features/data/domain/destination';
import { folderName } from '@/features/data/domain/folder-name';

const KEY = ['data', 'exportFolder'];

export const FolderSection = () => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const { data: folder } = useQuery({ queryKey: KEY, queryFn: chosenFolder });

  const refresh = () => queryClient.invalidateQueries({ queryKey: KEY });

  return (
    <Section title={t('data.folderTitle')} hint={t('data.folderHint')}>
      <Stack gap="field">
        <Text variant="caption">
          {folder
            ? t('data.folderChosen', { name: folderName(folder) })
            : t('data.folderNone')}
        </Text>

        <Button
          variant="outline"
          label={t(folder ? 'data.folderChange' : 'data.folderChoose')}
          onPress={() => void chooseFolder().then(refresh)}
        />

        {folder ? (
          <Button
            variant="ghost"
            label={t('data.folderForget')}
            onPress={() => void forgetFolder().then(refresh)}
          />
        ) : null}
      </Stack>
    </Section>
  );
};
