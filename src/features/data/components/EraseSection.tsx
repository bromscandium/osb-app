import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useToast } from '@/components/overlays/Toast';
import { Button } from '@/components/ui/Button';
import {
  eraseEverything,
  reloadAfterRestore,
} from '@/features/data/domain/restore';
import { CustomGuard } from '@/features/security/components/CustomGuard';
import { getLockSettings } from '@/features/security/domain/lock';

export const EraseSection = () => {
  const { t } = useTranslation();
  const toast = useToast();
  const [erasing, setErasing] = useState(false);
  const [locked, setLocked] = useState(false);

  useEffect(() => {
    void getLockSettings().then((value) =>
      setLocked(value.lockEnabled && value.hasSecret),
    );
  }, []);

  const erase = async () => {
    await eraseEverything();
    setErasing(false);

    if (!reloadAfterRestore()) toast(t('data.erased'), 'success');
  };

  return (
    <>
      <CustomGuard
        visible={erasing}
        locked={locked}
        destructive
        title={t('data.eraseConfirm')}
        hint={t('data.eraseConfirmHint')}
        confirmLabel={t('data.erase')}
        onCancel={() => setErasing(false)}
        onConfirm={erase}
      />

      <Button
        variant="destructive"
        label={t('data.erase')}
        onPress={() => setErasing(true)}
      />
    </>
  );
};
