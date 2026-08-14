import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Icon } from '@/components/icons/Icon';
import { useToast } from '@/components/overlays/Toast';
import { Section } from '@/components/rows/Section';
import { SelectRow } from '@/components/rows/SelectRow';
import { ToggleRow } from '@/components/rows/ToggleRow';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { heldPassword } from '@/features/data/domain/backup-password';
import {
  forgetLink,
  lastUploadAt,
  readLink,
  setUploadsAutomatically,
  uploadsAutomatically,
} from '@/features/cloud/domain/link';
import {
  cloudServiceById,
  cloudServices,
  type CloudService,
} from '@/features/cloud/domain/services';
import { CLOUD_FAILURES, uploadNewest } from '@/features/cloud/domain/upload';
import { useTheme } from '@/lib/theme';
import { CloudLinkOverlay } from './CloudLinkOverlay';

const LINK = ['cloud', 'link'];
const AUTO = ['cloud', 'auto'];
const LAST = ['cloud', 'last'];

export const CloudPanel = () => {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const theme = useTheme();
  const queryClient = useQueryClient();

  const { data: link } = useQuery({ queryKey: LINK, queryFn: readLink });
  const { data: auto } = useQuery({
    queryKey: AUTO,
    queryFn: uploadsAutomatically,
  });
  const { data: last } = useQuery({ queryKey: LAST, queryFn: lastUploadAt });
  const { data: password } = useQuery({
    queryKey: ['backup', 'password'],
    queryFn: heldPassword,
  });

  const [choosing, setChoosing] = useState<CloudService | null>(null);
  const [busy, setBusy] = useState(false);

  const connected = link?.kind === 'open' ? link : null;
  const service = cloudServiceById(
    link?.kind === 'none' ? null : (link?.serviceId ?? null),
  );
  const sealed = (password ?? '').length > 0;

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: LINK });
    void queryClient.invalidateQueries({ queryKey: AUTO });
    void queryClient.invalidateQueries({ queryKey: LAST });
  };

  const send = async () => {
    setBusy(true);
    const report = await uploadNewest();
    setBusy(false);

    if (report.kind === 'uploaded') {
      toast(t('cloud.uploaded', { name: report.name }), 'success');
      refresh();
      return;
    }

    if (report.kind === 'failed') {
      toast(t(CLOUD_FAILURES[report.failure]), 'error');
      return;
    }

    if (report.kind === 'locked') {
      toast(t('security.keysLocked'), 'error');
      return;
    }

    toast(
      t(report.kind === 'nothing' ? 'cloud.uploadNothing' : 'cloud.uploadOff'),
    );
  };

  const when = last ? new Date(last).toLocaleString(i18n.language) : null;

  return (
    <>
      <Section title={t('cloud.services')} hint={t('cloud.servicesHint')}>
        {cloudServices.map((entry) => (
          <SelectRow
            key={entry.id}
            name={entry.name}
            subtitle={t(entry.hintKey)}
            selected={connected !== null && service?.id === entry.id}
            trailing={
              entry.providerId === null ? null : t('cloud.chooseService')
            }
            leading={
              <Icon
                name={entry.icon}
                size={18}
                color={
                  entry.providerId === null
                    ? theme.mutedForeground
                    : theme.primary
                }
              />
            }
            onPress={() => {
              if (entry.providerId !== null) setChoosing(entry);
            }}
          />
        ))}
      </Section>

      <Section
        title={t('cloud.backup')}
        hint={
          connected && service
            ? t('cloud.linked', { name: service.name })
            : t('cloud.notLinked')
        }
      >
        <ToggleRow
          label={t('cloud.autoUpload')}
          hint={t('cloud.autoUploadHint')}
          value={auto ?? false}
          disabled={connected === null}
          onValueChange={(value) => {
            void setUploadsAutomatically(value).then(refresh);
          }}
        />

        <Text variant="caption">
          {when ? t('cloud.lastUpload', { when }) : t('cloud.neverUploaded')}
        </Text>

        <View className="gap-2 pt-2">
          <Button
            variant="outline"
            label={busy ? t('cloud.uploading') : t('cloud.uploadNow')}
            disabled={busy || connected === null}
            onPress={() => void send()}
          />

          {connected ? (
            <Button
              variant="ghost"
              label={t('connections.disconnect')}
              onPress={() => void forgetLink().then(refresh)}
            />
          ) : null}
        </View>
      </Section>

      <Section title={t('cloud.privacy')}>
        <Text variant="caption" tone={sealed ? 'muted' : 'destructive'}>
          {t(sealed ? 'cloud.sealedGood' : 'cloud.sealedWarning')}
        </Text>
      </Section>

      <CloudLinkOverlay
        service={choosing}
        onClose={() => setChoosing(null)}
        onLinked={() => {
          setChoosing(null);
          refresh();
        }}
      />
    </>
  );
};
