import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { BusyOverlay } from '@/components/overlays/BusyOverlay';
import { Overlay } from '@/components/overlays/Overlay';
import { OverlayTitle } from '@/components/overlays/OverlayTitle';
import { useToast } from '@/components/overlays/Toast';
import { ScrollArea } from '@/components/layout/ScrollArea';
import { Stack } from '@/components/layout/Stack';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/states/EmptyState';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { PassphrasePrompt } from '@/features/data/components/PassphrasePrompt';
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
import { sealsBackups } from '@/features/data/domain/sealing';
import {
  heldPassword,
  holdPassword,
} from '@/features/data/domain/backup-password';
import { formatBytes } from '@/lib/format/bytes';

type Asking = { entry: BackupEntry | null } | null;

export const BackupsPanel = () => {
  const { t, i18n } = useTranslation();
  const toast = useToast();

  const [entries, setEntries] = useState<BackupEntry[]>(() => listBackups());

  const { data: sealing = false } = useQuery({
    queryKey: ['backup', 'sealing'],
    queryFn: sealsBackups,
  });
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState<Asking>(null);
  const [sharing, setSharing] = useState<BackupEntry | null>(null);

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

    void run(async () => {
      await holdPassword(secret);

      return pending.entry === null
        ? createBackup(secret).then(() => t('backup.created'))
        : bringBack(pending.entry, secret);
    });
  };

  const make = () =>
    void run(async () => {
      if (!sealing) {
        await createBackup(null);

        return t('backup.created');
      }

      const held = await heldPassword();
      if (!held) {
        setAsking({ entry: null });
        return null;
      }

      await createBackup(held);

      return t('backup.created');
    });

  const open = (entry: BackupEntry) =>
    void run(async () => {
      if (!entry.sealed) return bringBack(entry, null);

      const held = await heldPassword();
      if (!held) {
        setAsking({ entry });
        return null;
      }

      const ledger = await ledgerOf(entry, held);
      if (!ledger) {
        setAsking({ entry });
        return null;
      }

      return bringBack(entry, held);
    });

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

      if (outcome.kind === 'refused') {
        throw new Error(t('data.folderRefused', { why: outcome.why }));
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
    <>
      <BusyOverlay visible={busy} />

      <PassphrasePrompt
        visible={asking !== null}
        confirming={asking?.entry === null}
        onCancel={() => setAsking(null)}
        onConfirm={answered}
      />

      <Overlay visible={sharing !== null} onClose={() => setSharing(null)}>
        <OverlayTitle>{t('data.exportDestination')}</OverlayTitle>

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

      <View className="flex-1 gap-4">
        <Button
          disabled={busy}
          label={sealing ? t('backup.nowSealed') : t('backup.now')}
          onPress={make}
        />

        {entries.length === 0 ? (
          <EmptyState
            icon="DatabaseBackup"
            title={t('backup.empty')}
            hint={t('backup.emptyHint')}
          />
        ) : (
          <ScrollArea className="flex-1">
            <Stack gap="field">
              {entries.map((entry) => (
                <Card key={entry.name}>
                  <Text variant="label">{when(entry)}</Text>
                  <Text variant="caption">
                    {formatBytes(entry.size, i18n.language)}
                    {entry.sealed ? ` · ${t('backup.sealed')}` : ''}
                  </Text>

                  <View className="flex-row gap-2 pt-3">
                    <View className="flex-1">
                      <Button
                        variant="outline"
                        disabled={busy}
                        label={t('backup.restoreThis')}
                        onPress={() => open(entry)}
                      />
                    </View>

                    <View className="flex-1">
                      <Button
                        variant="outline"
                        disabled={busy}
                        label={t('backup.saveCopy')}
                        onPress={() => setSharing(entry)}
                      />
                    </View>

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
                </Card>
              ))}
            </Stack>
          </ScrollArea>
        )}
      </View>
    </>
  );
};
