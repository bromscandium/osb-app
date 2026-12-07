import type { File } from 'expo-file-system';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { BusyOverlay } from '@/components/overlays/BusyOverlay';
import { useToast } from '@/components/overlays/Toast';
import { Button } from '@/components/ui/Button';
import { PassphrasePrompt } from '@/features/data/components/PassphrasePrompt';
import { heldPassword } from '@/features/data/domain/backup-password';
import { pickDatabase } from '@/features/data/domain/staging';
import {
  needsPassword,
  openPicked,
  unpackPhotos,
} from '@/features/data/domain/restore-file';
import {
  reloadAfterRestore,
  restoreBackup,
} from '@/features/data/domain/restore';
import { CustomGuard } from '@/features/security/components/CustomGuard';
import { getLockSettings } from '@/features/security/domain/lock';

export const RestoreFileButton = () => {
  const { t } = useTranslation();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState(false);
  const [locked, setLocked] = useState(false);
  const [sealed, setSealed] = useState<File | null>(null);

  useEffect(() => {
    void getLockSettings().then((value) =>
      setLocked(value.lockEnabled && value.hasSecret),
    );
  }, []);

  const bringIn = async (
    picked: File,
    password: string | null,
    typed = false,
  ) => {
    const opened = await openPicked(picked, password);

    if (opened.kind === 'wrongPassword') {
      if (!typed) setSealed(picked);
      else toast(t('backup.wrongPassword'), 'error');

      return;
    }

    if (opened.kind === 'photos') {
      await unpackPhotos(opened.archive);
      toast(t('data.photosRestored'), 'success');

      return;
    }

    await restoreBackup(opened.file);

    if (!reloadAfterRestore()) toast(t('data.restoreRestart'), 'success');
  };

  const guarded = async (task: () => Promise<void>) => {
    setBusy(true);

    try {
      await task();
    } catch (error) {
      toast(
        error instanceof Error
          ? `${t('data.importFailed')} ${error.message}`
          : t('data.importFailed'),
        'error',
      );
    } finally {
      setBusy(false);
    }
  };

  const restore = async () => {
    setAsking(false);

    const picked = await pickDatabase().catch(() => null);
    if (!picked) return;

    void guarded(async () => {
      const held = needsPassword(picked) ? await heldPassword() : null;

      await bringIn(picked, held);
    });
  };

  const answered = (secret: string) => {
    const picked = sealed;
    setSealed(null);

    if (picked) void guarded(() => bringIn(picked, secret, true));
  };

  return (
    <>
      <CustomGuard
        visible={asking}
        locked={locked}
        title={t('data.restoreConfirm')}
        hint={t('data.restoreConfirmHint')}
        confirmLabel={t('data.restore')}
        onCancel={() => setAsking(false)}
        onConfirm={() => void restore()}
      />

      <PassphrasePrompt
        visible={sealed !== null}
        confirming={false}
        onCancel={() => setSealed(null)}
        onConfirm={answered}
      />

      <BusyOverlay visible={busy} />

      <Button
        variant="outline"
        disabled={busy}
        label={t('data.restore')}
        onPress={() => setAsking(true)}
      />
    </>
  );
};
