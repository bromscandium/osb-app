import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Stack } from '@/components/layout/Stack';
import { Overlay } from '@/components/overlays/Overlay';
import { Text } from '@/components/ui/Text';
import { Button } from '@/components/ui/Button';

interface Props {
  visible: boolean;
  destructive?: boolean;
  onCancel: () => void;
  onConfirm: () => void | Promise<void>;
}

export const Confirm = ({
  visible,
  destructive = false,
  onCancel,
  onConfirm,
}: Props) => {
  const { t } = useTranslation();

  return (
    <Overlay visible={visible} onClose={onCancel}>
      <Stack gap="field">
        <Text variant="heading">{t('common.areYouSure')}</Text>

        <View className="flex-row gap-2">
          <View className="flex-1">
            <Button
              variant="outline"
              label={t('common.cancel')}
              onPress={onCancel}
            />
          </View>
          <View className="flex-1">
            <Button
              variant={destructive ? 'destructive' : 'primary'}
              label={t('common.confirm')}
              onPress={() => void onConfirm()}
            />
          </View>
        </View>
      </Stack>
    </Overlay>
  );
};
