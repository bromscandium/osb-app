import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Stack } from '@/components/layout/Stack';
import { Section } from '@/components/rows/Section';
import { Input } from '@/components/ui/Input';
import { Switch } from '@/components/ui/Switch';
import { Text } from '@/components/ui/Text';
import {
  asBackupDays,
  BACKUP_DAYS_DEFAULT,
  BACKUP_OFF,
} from '@/features/background/domain/jobs';
import { backupDays, setBackupDays } from '@/features/background/register';

const KEY = ['background', 'rhythm'];

export const RhythmSection = () => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const { data: days } = useQuery({ queryKey: KEY, queryFn: backupDays });
  const [typed, setTyped] = useState<string | null>(null);

  const refresh = () => queryClient.invalidateQueries({ queryKey: KEY });
  const current = days ?? BACKUP_OFF;
  const on = current !== BACKUP_OFF;
  const shown = typed ?? String(on ? current : BACKUP_DAYS_DEFAULT);

  const keep = (value: number) => {
    setTyped(null);
    void setBackupDays(value).then(refresh);
  };

  return (
    <Section title={t('backup.rhythmTitle')}>
      <Stack gap="inline">
        <View className="flex-row items-center gap-3">
          <Text variant="label" className="flex-1">
            {t('backup.everyDays')}
          </Text>

          <View className="w-20">
            <Input
              value={shown}
              editable={on}
              keyboardType="number-pad"
              maxLength={3}
              onChangeText={setTyped}
              onBlur={() => {
                const chosen = asBackupDays(typed ?? shown);

                keep(chosen === BACKUP_OFF ? BACKUP_DAYS_DEFAULT : chosen);
              }}
            />
          </View>

          <Switch
            value={on}
            onValueChange={(value) =>
              keep(
                value ? asBackupDays(shown) || BACKUP_DAYS_DEFAULT : BACKUP_OFF,
              )
            }
          />
        </View>

        <Text variant="caption">{t('backup.rhythmHint')}</Text>
      </Stack>
    </Section>
  );
};
