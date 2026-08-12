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
import {
  exportDestinations,
  type ExportDestination,
  type ExportOutcome,
} from '@/features/data/domain/destination';
import { Overlay } from '@/components/overlays/Overlay';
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
  const [pending, setPending] = useState<
    ((destination: ExportDestination) => Promise<ExportOutcome>) | null
  >(null);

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

  const reported = (outcome: ExportOutcome): string | null => {
    if (outcome.kind === 'saved') {
      return t('data.savedTo', { where: outcome.where });
    }

    return outcome.kind === 'shared' ? t('data.exportShared') : null;
  };

  const exportTo = (destination: ExportDestination) => {
    const task = pending;
    setPending(null);
    if (!task) return;

    void run('export', async () => reported(await task(destination)));
  };

  const run = async (name: string, task: () => Promise<string | null>) => {
    setBusy(true);

    try {
      const result = await task();
      if (result) toast(result, 'success');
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
    <DrawerScreen scroll title={t('settings.importExport')}>
      <Overlay visible={pending !== null} onClose={() => setPending(null)}>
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
              onPress={() => exportTo(destination)}
            />
          ))}
        </Stack>
      </Overlay>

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
                ['exportBackup', exportBackup],
                ['exportJson', exportJson],
                ['exportCsv', exportCsv],
              ] as const
            ).map(([key, task]) => (
              <View key={key} className="gap-2">
                <Text variant="caption">{t(`data.${key}Hint`)}</Text>
                <Button
                  variant="outline"
                  disabled={busy}
                  label={t(`data.${key}`)}
                  onPress={() => setPending(() => task)}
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
