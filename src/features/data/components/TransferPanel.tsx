import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { View } from 'react-native';
import { Stack } from '@/components/layout/Stack';
import { BusyOverlay } from '@/components/overlays/BusyOverlay';
import { Section } from '@/components/rows/Section';
import { useToast } from '@/components/overlays/Toast';
import { Button } from '@/components/ui/Button';
import {
  exportBackup,
  exportCsv,
  exportJson,
} from '@/features/data/domain/exporter';
import {
  type ExportDestination,
  type ExportOutcome,
} from '@/features/data/domain/destination';
import { DestinationSheet } from '@/features/data/components/DestinationSheet';
import { pickDatabase, stageImport } from '@/features/data/domain/staging';

export const TransferPanel = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<
    ((destination: ExportDestination) => Promise<ExportOutcome>) | null
  >(null);

  const toast = useToast();

  const importFromBluecoins = async () => {
    const picked = await pickDatabase();
    if (!picked) return null;

    await stageImport(picked);
    router.push('/import-map');

    return null;
  };

  const reported = (outcome: ExportOutcome): string | null => {
    if (outcome.kind === 'saved') {
      return t('data.savedTo', { where: outcome.where });
    }

    if (outcome.kind === 'refused') {
      throw new Error(t('data.folderRefused', { why: outcome.why }));
    }

    if (outcome.kind === 'shared') return t('data.exportShared');

    return t('data.folderNoChoice');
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
    <>
      <DestinationSheet
        visible={pending !== null}
        onClose={() => setPending(null)}
        onPick={exportTo}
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

        <Section title={t('data.exportTitle')} hint={t('data.exportHint')}>
          <View className="gap-5">
            {(
              [
                ['exportBackup', exportBackup],
                ['exportJson', exportJson],
                ['exportCsv', exportCsv],
              ] as const
            ).map(([key, task]) => (
              <View key={key}>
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

        <BusyOverlay visible={busy} />
      </Stack>
    </>
  );
};
