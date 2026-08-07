import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { importMessage } from '../domain/import-summary';
import { View } from 'react-native';
import { Stack } from '@/components/layout/Stack';
import { CustomGuard } from '@/features/security/components/CustomGuard';
import { BusyOverlay } from '@/components/overlays/BusyOverlay';
import { Section } from '@/components/rows/Section';
import { useToast } from '@/components/overlays/Toast';
import { DrawerScreen } from '@/components/layout/DrawerScreen';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import {
  exportBackup,
  exportCsv,
  exportJson,
} from '@/features/data/domain/exporter';
import { importBluecoins } from '@/features/data/domain/importer';
import { pickDatabase } from '@/features/data/domain/staging';
import {
  eraseEverything,
  reloadAfterRestore,
  restoreBackup,
} from '@/features/data/domain/restore';
import { getLockSettings } from '@/features/security/domain/lock';
import { useFormattingStore } from '@/store/formatting';

const ImportExportScreen = () => {
  const { t } = useTranslation();
  const baseCurrency = useFormattingStore((state) => state.baseCurrency);
  const setBaseCurrency = useFormattingStore((state) => state.setBaseCurrency);
  const [busy, setBusy] = useState(false);
  const [erasing, setErasing] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [locked, setLocked] = useState(false);

  useEffect(() => {
    void getLockSettings().then((value) =>
      setLocked(value.lockEnabled && value.hasSecret),
    );
  }, []);

  const restore = () =>
    run('restore', async () => {
      setRestoring(false);

      const picked = await pickDatabase();
      if (!picked) return null;

      await restoreBackup(picked);

      return reloadAfterRestore() ? null : t('data.restoreRestart');
    });

  const erase = async () => {
    await eraseEverything();
    setErasing(false);

    if (!reloadAfterRestore()) toast(t('data.erased'), 'success');
  };
  const toast = useToast();

  const importFromBluecoins = async () => {
    const picked = await pickDatabase();
    if (!picked) return null;

    const summary = await importBluecoins(picked, baseCurrency);
    if (summary.baseCurrency) await setBaseCurrency(summary.baseCurrency);

    const message = importMessage(summary);
    const base = t(message.key, message.values);

    return message.skippedKey
      ? `${base} ${t(message.skippedKey, { count: message.skipped })}`
      : base;
  };

  const run = async (name: string, task: () => Promise<string | null>) => {
    console.log('[data] start', name);
    setBusy(true);

    try {
      const result = await task();
      console.log('[data] done', name, result);
      if (result) toast(result, 'success');
    } catch (error) {
      console.error('[data] failed', name, error);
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
    <DrawerScreen scroll title={t('settings.importExport')}>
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

      <CustomGuard
        visible={restoring}
        locked={locked}
        title={t('data.restoreConfirm')}
        hint={t('data.restoreConfirmHint')}
        confirmLabel={t('data.restore')}
        onCancel={() => setRestoring(false)}
        onConfirm={restore}
      />

      <Stack>
        <Section
          title={t('data.importTitle')}
          hint={t('data.importBluecoinsHint')}
        >
          <Button
            variant="outline"
            disabled={busy}
            label={t('data.importBluecoins')}
            onPress={() => void run('import', importFromBluecoins)}
          />
        </Section>

        <Section title={t('data.restoreTitle')} hint={t('data.restoreHint')}>
          <Button
            variant="outline"
            disabled={busy}
            label={t('data.restore')}
            onPress={() => setRestoring(true)}
          />
        </Section>

        <Section
          title={t('data.exportTitle')}
          hint={t('data.exportHint')}
          footer={t('data.exportWarning')}
        >
          <View className="gap-5">
            {(
              [
                ['export backup', 'exportBackup', exportBackup],
                ['export json', 'exportJson', exportJson],
                ['export csv', 'exportCsv', exportCsv],
              ] as const
            ).map(([name, key, task]) => (
              <View key={key} className="gap-2">
                <Text variant="caption">{t(`data.${key}Hint`)}</Text>
                <Button
                  variant="outline"
                  disabled={busy}
                  label={t(`data.${key}`)}
                  onPress={() => void run(name, task)}
                />
              </View>
            ))}
          </View>
        </Section>

        <Section title={t('data.eraseTitle')} hint={t('data.eraseHint')}>
          <Button
            variant="destructive"
            disabled={busy}
            label={t('data.erase')}
            onPress={() => setErasing(true)}
          />
        </Section>

        <BusyOverlay visible={busy} />
      </Stack>
    </DrawerScreen>
  );
};

export default ImportExportScreen;
