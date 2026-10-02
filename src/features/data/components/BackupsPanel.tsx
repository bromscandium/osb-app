import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, View } from 'react-native';

import { BusyOverlay } from '@/components/overlays/BusyOverlay';
import { Confirm } from '@/components/overlays/Confirm';
import { useToast } from '@/components/overlays/Toast';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/states/EmptyState';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { useTheme } from '@/lib/theme';
import { Text } from '@/components/ui/Text';
import { RestoreFileButton } from '@/features/data/components/RestoreFileButton';
import { PassphrasePrompt } from '@/features/data/components/PassphrasePrompt';
import {
  createBackup,
  deleteBackup,
  ledgerOf,
  listBackups,
  restorePhotos,
  type BackupEntry,
} from '@/features/data/domain/backups';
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

const PAGE = 10;

const Gap = () => <View className="h-3" />;

export const BackupsPanel = () => {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const toast = useToast();

  const [entries, setEntries] = useState<BackupEntry[]>(() => listBackups());

  const { data: sealing = false } = useQuery({
    queryKey: ['backup', 'sealing'],
    queryFn: sealsBackups,
  });
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState<Asking>(null);
  const [confirming, setConfirming] = useState<BackupEntry | null>(null);
  const [removing, setRemoving] = useState<BackupEntry | null>(null);
  const [count, setCount] = useState(PAGE);
  const visible = entries.slice(0, count);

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

  const when = (entry: BackupEntry) =>
    new Intl.DateTimeFormat(i18n.language, {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(entry.takenAt));

  return (
    <>
      <Confirm
        visible={removing !== null}
        title={removing?.name ?? ''}
        confirmLabel={t('common.delete')}
        cancelLabel={t('common.cancel')}
        destructive
        onCancel={() => setRemoving(null)}
        onConfirm={() => {
          const chosen = removing;
          setRemoving(null);

          if (!chosen) return;

          void run(() => {
            deleteBackup(chosen.name);

            return Promise.resolve(t('backup.deleted'));
          });
        }}
      />

      <Confirm
        visible={confirming !== null}
        title={t('data.restoreConfirm')}
        confirmLabel={t('common.restore')}
        cancelLabel={t('common.cancel')}
        onCancel={() => setConfirming(null)}
        onConfirm={() => {
          const chosen = confirming;
          setConfirming(null);

          if (chosen) open(chosen);
        }}
      />

      <BusyOverlay visible={busy} />

      <PassphrasePrompt
        visible={asking !== null}
        confirming={asking?.entry === null}
        onCancel={() => setAsking(null)}
        onConfirm={answered}
      />

      <View className="flex-1 gap-4">
        <Button
          disabled={busy}
          label={sealing ? t('backup.nowSealed') : t('backup.now')}
          onPress={make}
        />

        <RestoreFileButton />

        {entries.length === 0 ? (
          <EmptyState
            icon="DatabaseBackup"
            title={t('backup.empty')}
            hint={t('backup.emptyHint')}
          />
        ) : (
          <FlatList
            className="flex-1"
            data={visible}
            keyExtractor={(entry) => entry.name}
            showsVerticalScrollIndicator={false}
            ItemSeparatorComponent={Gap}
            onEndReachedThreshold={0.4}
            onEndReached={() => {
              if (count < entries.length) setCount(count + PAGE);
            }}
            renderItem={({ item: entry }) => (
              <Card>
                <View className="flex-row items-center gap-3">
                  <View className="flex-1">
                    <Text variant="label">{when(entry)}</Text>
                    <Text variant="caption">
                      {formatBytes(entry.size, i18n.language)}
                      {entry.sealed ? ` · ${t('backup.sealed')}` : ''}
                    </Text>
                  </View>

                  <IconButton
                    icon="Trash2"
                    label={t('common.delete')}
                    tone={theme.destructive}
                    disabled={busy}
                    onPress={() => setRemoving(entry)}
                  />
                </View>

                <View className="pt-3">
                  <Button
                    variant="outline"
                    disabled={busy}
                    label={t('backup.restoreThis')}
                    onPress={() => setConfirming(entry)}
                  />
                </View>
              </Card>
            )}
          />
        )}
      </View>
    </>
  );
};
