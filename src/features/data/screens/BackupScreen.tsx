import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { BusyOverlay } from '@/components/overlays/BusyOverlay';
import { Overlay } from '@/components/overlays/Overlay';
import { useToast } from '@/components/overlays/Toast';
import { DrawerScreen } from '@/components/layout/DrawerScreen';
import { Stack } from '@/components/layout/Stack';
import { Section } from '@/components/rows/Section';
import { EmptyState } from '@/components/states/EmptyState';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { CustomGuard } from '@/features/security/components/CustomGuard';
import {
  createBackup,
  deleteBackup,
  listBackups,
  type BackupEntry,
} from '@/features/data/domain/backups';
import {
  deliver,
  exportDestinations,
  type ExportDestination,
} from '@/features/data/domain/destination';
import {
  reloadAfterRestore,
  restoreBackup,
} from '@/features/data/domain/restore';
import { getLockSettings } from '@/features/security/domain/lock';
import { formatBytes } from '@/lib/format/bytes';

const BackupScreen = () => {
  const { t, i18n } = useTranslation();
  const toast = useToast();

  const [entries, setEntries] = useState<BackupEntry[]>([]);
  const [busy, setBusy] = useState(false);
  const [locked, setLocked] = useState(false);
  const [restoring, setRestoring] = useState<BackupEntry | null>(null);
  const [sharing, setSharing] = useState<BackupEntry | null>(null);

  const refresh = useCallback(() => setEntries(listBackups()), []);

  useEffect(() => {
    const load = async () => {
      setEntries(listBackups());

      const settings = await getLockSettings();
      setLocked(settings.lockEnabled && settings.hasSecret);
    };

    void load();
  }, []);

  const run = async (task: () => Promise<string | null>) => {
    setBusy(true);

    try {
      const message = await task();
      if (message) toast(message, 'success');
    } catch (error) {
      toast(
        error instanceof Error ? error.message : t('data.importFailed'),
        'error',
      );
    } finally {
      refresh();
      setBusy(false);
    }
  };

  const saveCopy = (destination: ExportDestination) => {
    const entry = sharing;
    setSharing(null);
    if (!entry) return;

    void run(async () => {
      const outcome = await deliver(
        entry.file,
        'application/octet-stream',
        destination,
      );

      if (outcome.kind === 'saved') {
        return t('data.savedTo', { where: outcome.where });
      }

      return outcome.kind === 'shared' ? t('data.exportShared') : null;
    });
  };

  const when = (entry: BackupEntry) =>
    new Intl.DateTimeFormat(i18n.language, {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(entry.takenAt));

  return (
    <DrawerScreen scroll title={t('settings.backup')}>
      <BusyOverlay visible={busy} />

      <CustomGuard
        visible={restoring !== null}
        locked={locked}
        title={t('data.restoreConfirm')}
        hint={t('data.restoreConfirmHint')}
        confirmLabel={t('data.restore')}
        onCancel={() => setRestoring(null)}
        onConfirm={() => {
          const entry = restoring;
          setRestoring(null);
          if (!entry) return;

          void run(async () => {
            await restoreBackup(entry.file);

            return reloadAfterRestore() ? null : t('data.restoreRestart');
          });
        }}
      />

      <Overlay visible={sharing !== null} onClose={() => setSharing(null)}>
        <Text variant="heading" className="mb-3">
          {t('data.exportDestination')}
        </Text>

        <Stack gap="field">
          {exportDestinations.map((destination) => (
            <Button
              key={destination}
              variant={destination === 'folder' ? 'primary' : 'outline'}
              label={t(
                destination === 'folder'
                  ? 'data.saveToFolder'
                  : 'data.shareFile',
              )}
              onPress={() => saveCopy(destination)}
            />
          ))}
        </Stack>
      </Overlay>

      <Stack>
        <Section title={t('settings.backup')} hint={t('backup.folderHint')}>
          <Button
            disabled={busy}
            label={t('backup.now')}
            onPress={() =>
              void run(async () => {
                await createBackup();

                return t('backup.created');
              })
            }
          />
        </Section>

        {entries.length === 0 ? (
          <EmptyState
            icon="DatabaseBackup"
            title={t('backup.empty')}
            hint={t('backup.emptyHint')}
          />
        ) : (
          <View className="gap-5">
            {entries.map((entry) => (
              <View key={entry.name} className="gap-2">
                <Text variant="label">{when(entry)}</Text>
                <Text variant="caption">
                  {formatBytes(entry.size, i18n.language)}
                </Text>

                <Button
                  variant="outline"
                  disabled={busy}
                  label={t('backup.restoreThis')}
                  onPress={() => setRestoring(entry)}
                />

                <Button
                  variant="outline"
                  disabled={busy}
                  label={t('backup.saveCopy')}
                  onPress={() => setSharing(entry)}
                />

                <Button
                  variant="destructive"
                  disabled={busy}
                  label={t('common.delete')}
                  onPress={() =>
                    void run(() => {
                      deleteBackup(entry.name);

                      return Promise.resolve(t('backup.deleted'));
                    })
                  }
                />
              </View>
            ))}
          </View>
        )}
      </Stack>
    </DrawerScreen>
  );
};

export default BackupScreen;
