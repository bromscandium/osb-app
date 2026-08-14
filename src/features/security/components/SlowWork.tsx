import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Stack } from '@/components/layout/Stack';
import { Text } from '@/components/ui/Text';

interface Props {
  share: number | null;
}

const FULL = 100;

export const SlowWork = ({ share }: Props) => {
  const { t } = useTranslation();

  if (share === null) return null;

  const percent = Math.round(Math.min(1, Math.max(0, share)) * FULL);

  return (
    <Stack gap="inline">
      <View className="h-1.5 overflow-hidden rounded-full bg-muted">
        <View
          className="h-full rounded-full bg-primary"
          style={{ width: `${Math.max(2, percent)}%` }}
        />
      </View>

      <Text variant="caption">{t('security.slowHint')}</Text>
    </Stack>
  );
};
