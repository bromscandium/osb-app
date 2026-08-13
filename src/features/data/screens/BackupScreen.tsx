import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { BusyOverlay } from '@/components/overlays/BusyOverlay';
import { Overlay } from '@/components/overlays/Overlay';
import { useToast } from '@/components/overlays/Toast';
import { DrawerScreen } from '@/components/layout/DrawerScreen';
import { Stack } from '@/components/layout/Stack';
import { Section } from '@/components/rows/Section';
import { ToggleRow } from '@/components/rows/ToggleRow';
import { EmptyState } from '@/components/states/EmptyState';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { SecretPrompt } from '@/features/security/components/SecretPrompt';
import {
  backupBundle,
  createBackup,
  deleteBackup,
  ledgerOf,
  listBackups,
  restorePhotos,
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

type Asking = { entry: BackupEntry | null } | null;

const BackupScreen = () => {
  const { t, i18n } = useTranslation();
  const toast = useToast();

  const [entries, setEntries] = useState<BackupEntry[]>([]);
  const [busy, setBusy] = useState(false);
  const [locked, setLocked] = useState(false);
  const [sealing, setSealing] = useState(false);
  const [asking, setAsking] = useState<Asking>(null);
  const [sharing, setSharing] = useState<BackupEntry | null>(null);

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
      setEntries(listBackups());
      setBusy(false);
    }
  };

  const bringBack = async (entry: BackupEntry, password: string | null) => {
    const ledger = await ledgerOf(entry, password);
    if (!ledger) return t('backup.wrongPassword');

    await restorePhotos(entry, password);
    await restoreBackup(ledger);

    return reloadAfterRestore() ? null : t('data.restoreRestart');
  };

  const answered = (secret: string) => {
    const pending = asking;
    setAsking(null);
    if (!pending) return;

    void run(() =>
      pending.entry === null
        ? createBackup(secret).then(() => t('backup.created'))
        : bringBack(pending.entry, secret),
    );
  };

  const saveCopy = (destination: ExportDestination) => {
    const entry = sharing;
    setSharing(null);
    if (!entry) return;

    void run(async () => {
      const bundle = await backupBundle(entry);
      if (!bundle) return null;

      const outcome = await deliver(bundle, 'application/zip', destination);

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

      <SecretPrompt
        visible={asking !== null}
        title={t('backup.encrypt')}
        hint={t('backup.encryptHint')}
        confirmLabel={t('common.confirm')}
        onCancel={() => setAsking(null)}
        onConfirm={answered}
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
          <Stack gap="field">
            <ToggleRow
              label={t('backup.encrypt')}
              hint={t('backup.encryptHint')}
              value={sealing}
              onValueChange={setSealing}
            />

            <Button
              disabled={busy || (sealing && !locked)}
              label={t('backup.now')}
              onPress={() => {
                if (sealing) {
                  setAsking({ entry: null });
                  return;
                }

                void run(async () => {
                  await createBackup(null);

                  return t('backup.created');
                });
              }}
            />
          </Stack>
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
                  {entry.sealed ? ` · ${t('backup.sealed')}` : ''}
                </Text>

                <Button
                  variant="outline"
                  disabled={busy}
                  label={t('backup.restoreThis')}
                  onPress={() => {
                    if (entry.sealed) {
                      setAsking({ entry });
                      return;
                    }

                    void run(() => bringBack(entry, null));
                  }}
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
