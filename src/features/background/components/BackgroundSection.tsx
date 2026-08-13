import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import { Stack } from '@/components/layout/Stack';
import { Section } from '@/components/rows/Section';
import { ToggleRow } from '@/components/rows/ToggleRow';
import { Text } from '@/components/ui/Text';
import { backgroundJobList } from '../domain/jobs';
import {
  autoBackupEnabled,
  backgroundAvailable,
  backgroundEnabled,
  lastBackgroundRun,
  lastBackgroundWork,
  setAutoBackup,
  setBackgroundEnabled,
} from '../register';

const KEY = ['background', 'state'];

export const BackgroundSection = () => {
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();

  const { data } = useQuery({
    queryKey: KEY,
    queryFn: async () => ({
      available: await backgroundAvailable(),
      enabled: await backgroundEnabled(),
      lastRun: await lastBackgroundRun(),
      lastWork: await lastBackgroundWork(),
      autoBackup: await autoBackupEnabled(),
    }),
  });

  const moment = (iso: string | null | undefined) =>
    iso
      ? new Intl.DateTimeFormat(i18n.language, {
          dateStyle: 'medium',
          timeStyle: 'short',
        }).format(new Date(iso))
      : null;

  const when = moment(data?.lastRun);
  const worked = moment(data?.lastWork);

  return (
    <Section title={t('background.title')} hint={t('background.hint')}>
      <Stack gap="field">
        <ToggleRow
          label={t('background.enable')}
          hint={
            data?.available === false
              ? t('background.unavailable')
              : t('background.enableHint')
          }
          value={data?.enabled ?? false}
          disabled={data?.available === false}
          onValueChange={(value) => {
            void setBackgroundEnabled(value).then(() =>
              queryClient.invalidateQueries({ queryKey: KEY }),
            );
          }}
        />

        <ToggleRow
          label={t('background.enableBackup')}
          hint={t('background.backupHint')}
          value={data?.autoBackup ?? false}
          disabled={!data?.enabled}
          onValueChange={(value) => {
            void setAutoBackup(value).then(() =>
              queryClient.invalidateQueries({ queryKey: KEY }),
            );
          }}
        />

        {backgroundJobList.map((job) => (
          <Stack key={job.key} gap="inline">
            <Text variant="label">{t(job.labelKey)}</Text>
            <Text variant="caption">{t(job.hintKey)}</Text>
          </Stack>
        ))}

        <Text variant="caption">
          {when ? t('background.lastRun', { when }) : t('background.never')}
        </Text>

        {worked ? (
          <Text variant="caption">
            {t('background.lastWork', { when: worked })}
          </Text>
        ) : null}
      </Stack>
    </Section>
  );
};
