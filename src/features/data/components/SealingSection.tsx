import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import { Stack } from '@/components/layout/Stack';
import { Section } from '@/components/rows/Section';
import { ToggleRow } from '@/components/rows/ToggleRow';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { sealsBackups, setSealsBackups } from '@/features/data/domain/sealing';
import {
  forgetPassword,
  heldPassword,
} from '@/features/data/domain/backup-password';

export const SealingSection = () => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const { data: sealing } = useQuery({
    queryKey: ['backup', 'sealing'],
    queryFn: sealsBackups,
  });

  const { data: held } = useQuery({
    queryKey: ['backup', 'password'],
    queryFn: heldPassword,
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['backup'] });

  return (
    <Section title={t('security.backupEncryption')}>
      <Stack gap="field">
        <ToggleRow
          label={t('security.backupSealing')}
          hint={t('security.backupSealingHint')}
          value={sealing ?? false}
          onValueChange={(value) => {
            void setSealsBackups(value).then(refresh);
          }}
        />

        <Text variant="caption">
          {held ? t('data.passwordHint') : t('data.passwordMissing')}
        </Text>

        {held ? (
          <Button
            variant="ghost"
            label={t('data.passwordForget')}
            onPress={() => {
              void forgetPassword().then(refresh);
            }}
          />
        ) : null}
      </Stack>
    </Section>
  );
};
