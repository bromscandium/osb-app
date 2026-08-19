import { cloudProviderById } from '@/features/cloud/domain/providers';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Field } from '@/components/fields/Field';
import { SecretField } from '@/components/fields/SecretField';
import { Overlay } from '@/components/overlays/Overlay';
import { OverlayBody } from '@/components/overlays/OverlayBody';
import { OverlayTitle } from '@/components/overlays/OverlayTitle';
import { useToast } from '@/components/overlays/Toast';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { holdLink } from '@/features/cloud/domain/link';
import { type CloudService } from '@/features/cloud/domain/services';
import { CLOUD_FAILURES } from '@/features/cloud/domain/upload';

interface Props {
  service: CloudService | null;
  onClose: () => void;
  onLinked: () => void;
}

export const CloudLinkOverlay = ({ service, onClose, onLinked }: Props) => {
  const { t } = useTranslation();
  const toast = useToast();
  const [typed, setTyped] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const provider = cloudProviderById(service?.providerId ?? null);
  const ready =
    provider !== null &&
    provider.fields.every((field) => (typed[field.id] ?? '').trim().length > 0);

  const close = () => {
    setTyped({});
    setBusy(false);
    onClose();
  };

  const link = async () => {
    if (!provider || !service) return;

    setBusy(true);
    const reachable = await provider.list(typed);

    if (!reachable.ok) {
      setBusy(false);
      toast(t(CLOUD_FAILURES[reachable.error.kind]), 'error');
      return;
    }

    const outcome = await holdLink(service.id, typed);
    setBusy(false);

    if (outcome === 'locked') {
      toast(t('security.keysLocked'), 'error');
      return;
    }

    close();
    onLinked();
  };

  return (
    <Overlay visible={service !== null} onClose={close}>
      <OverlayTitle>{service?.name ?? ''}</OverlayTitle>

      <OverlayBody>
        <View className="gap-3">
          <Text variant="caption">{service ? t(service.hintKey) : ''}</Text>

          {provider?.fields.map((field) =>
            field.secret ? (
              <SecretField
                key={field.id}
                label={t(field.labelKey)}
                revealLabel={t('security.reveal')}
                hideLabel={t('security.hide')}
                value={typed[field.id] ?? ''}
                onChangeText={(value) =>
                  setTyped((held) => ({ ...held, [field.id]: value }))
                }
              />
            ) : (
              <Field
                key={field.id}
                label={t(field.labelKey)}
                value={typed[field.id] ?? ''}
                autoCapitalize="none"
                autoCorrect={false}
                onChangeText={(value) =>
                  setTyped((held) => ({ ...held, [field.id]: value }))
                }
              />
            ),
          )}

          <View className="flex-row gap-2 pt-2">
            <View className="flex-1">
              <Button
                variant="outline"
                label={t('common.cancel')}
                onPress={close}
              />
            </View>
            <View className="flex-1">
              <Button
                label={busy ? t('connections.connecting') : t('cloud.connect')}
                disabled={!ready || busy}
                onPress={() => void link()}
              />
            </View>
          </View>
        </View>
      </OverlayBody>
    </Overlay>
  );
};
