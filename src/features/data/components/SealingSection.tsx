import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Section } from '@/components/rows/Section';
import { Choice } from '@/components/ui/Choice';
import { Press } from '@/components/ui/Press';
import { Text } from '@/components/ui/Text';
import { PassphrasePrompt } from '@/features/data/components/PassphrasePrompt';
import { sealsBackups, setSealsBackups } from '@/features/data/domain/sealing';
import {
  forgetPassword,
  holdPassword,
} from '@/features/data/domain/backup-password';
import { useSquare } from '@/hooks/useSquare';

export const SealingSection = () => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const square = useSquare();
  const [asking, setAsking] = useState(false);

  const { data: sealing = false } = useQuery({
    queryKey: ['backup', 'sealing'],
    queryFn: sealsBackups,
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['backup'] });

  const turnOff = async () => {
    await setSealsBackups(false);
    await forgetPassword();
    await refresh();
  };

  const turnOn = async (password: string) => {
    setAsking(false);
    await holdPassword(password);
    await setSealsBackups(true);
    await refresh();
  };

  return (
    <Section title={t('security.backupEncryption')}>
      <PassphrasePrompt
        visible={asking}
        confirming
        onCancel={() => setAsking(false)}
        onConfirm={turnOn}
      />

      <View className="flex-row items-center gap-3">
        <Text variant="label" className="flex-1">
          {t('security.backupSealing')}
        </Text>

        <Press
          accessibilityRole="checkbox"
          accessibilityLabel={t('security.backupSealing')}
          accessibilityState={{ checked: sealing }}
          onPress={() => (sealing ? void turnOff() : setAsking(true))}
          className="items-center justify-center"
          style={square(36)}
        >
          <Choice checked={sealing} />
        </Press>
      </View>
    </Section>
  );
};
