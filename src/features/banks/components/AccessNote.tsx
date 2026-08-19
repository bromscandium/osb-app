import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Overlay } from '@/components/overlays/Overlay';
import { OverlayTitle } from '@/components/overlays/OverlayTitle';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import {
  ACCESS_LABELS,
  type Institution,
} from '@/features/banks/domain/institutions';

interface Props {
  institution: Institution | null;
  onClose: () => void;
}

export const AccessNote = ({ institution, onClose }: Props) => {
  const { t } = useTranslation();

  return (
    <Overlay visible={institution !== null} onClose={onClose}>
      <OverlayTitle>{institution?.name ?? ''}</OverlayTitle>

      <View className="gap-3">
        <Text variant="label" tone="muted">
          {institution ? t(ACCESS_LABELS[institution.access]) : ''}
        </Text>

        <Text variant="caption">
          {institution ? t(institution.hintKey) : ''}
        </Text>

        <Button variant="outline" label={t('common.close')} onPress={onClose} />
      </View>
    </Overlay>
  );
};
