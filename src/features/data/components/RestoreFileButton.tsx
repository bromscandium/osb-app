import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { BusyOverlay } from '@/components/overlays/BusyOverlay';
import { useToast } from '@/components/overlays/Toast';
import { Button } from '@/components/ui/Button';
import { pickDatabase } from '@/features/data/domain/staging';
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

  useEffect(() => {
    void getLockSettings().then((value) =>
      setLocked(value.lockEnabled && value.hasSecret),
    );
  }, []);

  const restore = async () => {
    setAsking(false);
    setBusy(true);

    try {
      const picked = await pickDatabase();
      if (!picked) return;

      await restoreBackup(picked);

      if (!reloadAfterRestore()) toast(t('data.restoreRestart'), 'success');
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

  return (
    <>
      <CustomGuard
        visible={asking}
        locked={locked}
        title={t('data.restoreConfirm')}
        hint={t('data.restoreConfirmHint')}
        confirmLabel={t('data.restore')}
        onCancel={() => setAsking(false)}
        onConfirm={restore}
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
