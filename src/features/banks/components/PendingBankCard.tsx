import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Icon } from '@/components/icons/Icon';
import { Section } from '@/components/rows/Section';
import { Text } from '@/components/ui/Text';
import { IconButton } from '@/components/ui/IconButton';
import { ConnectionSheet } from '@/features/banks/components/ConnectionSheet';
import type { Institution } from '@/features/banks/domain/institutions';
import { useTheme } from '@/lib/theme';

interface Props {
  institution: Institution;
  providerId: string;
}

export const PendingBankCard = ({ institution, providerId }: Props) => {
  const { t } = useTranslation();
  const theme = useTheme();
  const [tuning, setTuning] = useState(false);

  return (
    <Section
      title={institution.name}
      large
      leading={<Icon name={institution.icon} size={26} color={theme.primary} />}
      action={
        <View className="flex-row items-center gap-2">
          <IconButton
            icon="Settings"
            label={t('settings.title')}
            tone={theme.mutedForeground}
            onPress={() => setTuning(true)}
          />
          <IconButton
            icon="RefreshCw"
            label={t('connections.loadAccounts')}
            tone={theme.primary}
            onPress={() => setTuning(true)}
          />
        </View>
      }
    >
      <Text variant="caption">{t('connections.notConnected')}</Text>

      <ConnectionSheet
        connectionId={null}
        institutionId={institution.id}
        providerId={providerId}
        label={institution.name}
        visible={tuning}
        onClose={() => setTuning(false)}
      />
    </Section>
  );
};
