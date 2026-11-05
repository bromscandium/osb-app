import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Section } from '@/components/rows/Section';
import { Choice } from '@/components/ui/Choice';
import { Press } from '@/components/ui/Press';
import { Text } from '@/components/ui/Text';
import { sealsBackups } from '@/features/data/domain/sealing';
import { useSquare } from '@/hooks/useSquare';

export const SealingSection = () => {
  const { t } = useTranslation();
  const square = useSquare();
  const router = useRouter();

  const { data: sealing = false } = useQuery({
    queryKey: ['backup', 'sealing'],
    queryFn: sealsBackups,
  });

  return (
    <Section title={t('security.backupEncryption')}>
      <View className="flex-row items-center gap-3">
        <Text variant="label" className="flex-1">
          {t('security.backupSealing')}
        </Text>

        <Press
          accessibilityRole="checkbox"
          accessibilityLabel={t('security.backupSealing')}
          accessibilityState={{ checked: sealing }}
          onPress={() =>
            router.push({
              pathname: '/password',
              params: { purpose: 'backup' },
            })
          }
          className="items-center justify-center"
          style={square(36)}
        >
          <Choice checked={sealing} />
        </Press>
      </View>
    </Section>
  );
};
