import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Icon } from '@/components/icons/Icon';
import { Stack } from '@/components/layout/Stack';
import { Section } from '@/components/rows/Section';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/lib/theme';
import { anyDuty, backgroundJobList } from '../domain/jobs';
import {
  backgroundAvailable,
  backgroundDuties,
  lastBackgroundRun,
  lastBackgroundWork,
} from '../register';

const KEY = ['background', 'state'];

export const BackgroundSection = () => {
  const { t, i18n } = useTranslation();
  const theme = useTheme();

  const { data } = useQuery({
    queryKey: KEY,
    queryFn: async () => ({
      available: await backgroundAvailable(),
      duties: await backgroundDuties(),
      lastRun: await lastBackgroundRun(),
      lastWork: await lastBackgroundWork(),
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
  const duties = data?.duties;
  const working = duties ? anyDuty(duties) : false;

  return (
    <Stack>
      <Section title={t('background.title')} hint={t('background.hint')}>
        <Stack gap="field">
          {backgroundJobList.map((job) => {
            const on = duties?.[job.key] ?? false;

            return (
              <View key={job.key} className="flex-row items-start gap-3">
                <Icon
                  name={on ? 'Check' : 'Ban'}
                  size={18}
                  color={on ? theme.income : theme.mutedForeground}
                />

                <View className="flex-1">
                  <Text variant="label" tone={on ? 'default' : 'muted'}>
                    {t(job.labelKey)}
                  </Text>
                  <Text variant="caption">
                    {on ? t(job.hintKey) : t(job.whereKey)}
                  </Text>
                </View>
              </View>
            );
          })}
        </Stack>
      </Section>

      <Section title={t('background.state')}>
        <Stack gap="inline">
          <Text variant="caption">
            {data?.available === false
              ? t('background.unavailable')
              : working
                ? t('background.working')
                : t('background.idle')}
          </Text>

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
    </Stack>
  );
};
