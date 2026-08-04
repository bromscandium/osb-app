import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { CustomSection } from '@/components/customs/CustomSection';
import { DrawerScreen } from '@/components/layout/drawer-screen';
import { LAYOUT } from '@/lib/spacing';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { exportBackup, exportCsv, exportJson } from '@/features/data/exporter';
import { importBluecoins, pickDatabase } from '@/features/data/importer';
import { reloadAfterRestore, restoreBackup } from '@/features/data/restore';

const ImportExportScreen = () => {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  const run = async (task: () => Promise<string | null>) => {
    setBusy(true);
    setFailed(false);
    setMessage(null);

    try {
      setMessage(await task());
    } catch (error) {
      setFailed(true);
      setMessage(
        // The cause is shown rather than swallowed: "that file could not be
        // read" is the same message whether the file is the wrong format or
        // the copy failed, and those need different fixes.
        error instanceof Error
          ? `${t('data.importFailed')} ${error.message}`
          : t('data.importFailed'),
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <DrawerScreen
      scroll
      className={LAYOUT.screen}
      title={t('settings.importExport')}
    >
      <View className="gap-4">
        <CustomSection
          title={t('data.importTitle')}
          hint={t('data.importBluecoinsHint')}
        >
          <Button
            variant="outline"
            disabled={busy}
            label={t('data.importBluecoins')}
            onPress={() =>
              void run(async () => {
                const uri = await pickDatabase();
                if (!uri) return null;

                const summary = await importBluecoins(uri);
                const base = t('data.imported', {
                  transactions: summary.transactions,
                  accounts: summary.accounts,
                  categories: summary.categories,
                });

                return summary.skipped > 0
                  ? `${base} ${t('data.importSkipped', { count: summary.skipped })}`
                  : base;
              })
            }
          />
        </CustomSection>

        <CustomSection
          title={t('data.restoreTitle')}
          hint={t('data.restoreHint')}
        >
          <Button
            variant="outline"
            disabled={busy}
            label={t('data.restore')}
            onPress={() =>
              void run(async () => {
                const uri = await pickDatabase();
                if (!uri) return null;

                await restoreBackup(uri);
                return reloadAfterRestore() ? null : t('data.restoreRestart');
              })
            }
          />
        </CustomSection>

        <CustomSection title={t('data.exportTitle')}>
          <View className="gap-2 pt-2">
            <Button
              variant="outline"
              disabled={busy}
              label={t('data.exportBackup')}
              onPress={() => void run(exportBackup)}
            />
            <Text variant="caption">{t('data.exportBackupHint')}</Text>

            <Button
              variant="outline"
              disabled={busy}
              label={t('data.exportJson')}
              onPress={() => void run(exportJson)}
            />
            <Text variant="caption">{t('data.exportJsonHint')}</Text>

            <Button
              variant="outline"
              disabled={busy}
              label={t('data.exportCsv')}
              onPress={() => void run(exportCsv)}
            />
            <Text variant="caption">{t('data.exportCsvHint')}</Text>
          </View>
        </CustomSection>

        {busy ? <Text variant="caption">{t('data.working')}</Text> : null}
        {message ? (
          <Text variant="caption" tone={failed ? 'destructive' : 'default'}>
            {message}
          </Text>
        ) : null}
      </View>
    </DrawerScreen>
  );
};

export default ImportExportScreen;
