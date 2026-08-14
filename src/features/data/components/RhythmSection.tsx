import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Field } from '@/components/fields/Field';
import { Stack } from '@/components/layout/Stack';
import { Section } from '@/components/rows/Section';
import { ToggleRow } from '@/components/rows/ToggleRow';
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
  const shown = typed ?? (current === BACKUP_OFF ? '' : String(current));

  return (
    <Section title={t('backup.rhythmTitle')}>
      <Stack gap="field">
        <ToggleRow
          label={t('backup.rhythmOn')}
          hint={t('backup.rhythmHint')}
          value={current !== BACKUP_OFF}
          onValueChange={(value) => {
            setTyped(null);
            void setBackupDays(value ? BACKUP_DAYS_DEFAULT : BACKUP_OFF).then(
              refresh,
            );
          }}
        />

        {current !== BACKUP_OFF ? (
          <View className="w-28">
            <Field
              label={t('backup.everyDays')}
              value={shown}
              keyboardType="number-pad"
              maxLength={3}
              onChangeText={setTyped}
              onBlur={() => {
                const chosen = asBackupDays(typed ?? shown);
                setTyped(null);

                void setBackupDays(
                  chosen === BACKUP_OFF ? BACKUP_DAYS_DEFAULT : chosen,
                ).then(refresh);
              }}
            />
          </View>
        ) : null}
      </Stack>
    </Section>
  );
};
