import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { CustomConfirm } from '@/components/customs/CustomConfirm';
import { CustomLoader } from '@/components/customs/CustomLoader';
import { CustomSection } from '@/components/customs/CustomSection';
import { useToast } from '@/components/customs/CustomToast';
import { DrawerScreen } from '@/components/layout/drawer-screen';
import { LAYOUT } from '@/lib/spacing';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { exportBackup, exportCsv, exportJson } from '@/features/data/exporter';
import { importBluecoins } from '@/features/data/importer';
import { pickDatabase } from '@/features/data/staging';
import {
  eraseEverything,
  reloadAfterRestore,
  restoreBackup,
} from '@/features/data/restore';
import { getLockSettings } from '@/features/security/lock';
import { SecretPrompt } from '@/features/security/SecretPrompt';
import { usePreferencesStore } from '@/store/preferences';

const ImportExportScreen = () => {
  const { t } = useTranslation();
  const setBaseCurrency = usePreferencesStore((state) => state.setBaseCurrency);
  const [busy, setBusy] = useState(false);
  const [erasing, setErasing] = useState(false);
  const [locked, setLocked] = useState(false);

  useEffect(() => {
    void getLockSettings().then((value) =>
      setLocked(value.lockEnabled && value.hasSecret),
    );
  }, []);

  const erase = () => {
    eraseEverything();
    setErasing(false);

    if (!reloadAfterRestore()) toast(t('data.erased'), 'success');
  };
  const toast = useToast();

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
    <DrawerScreen
      scroll
      className={LAYOUT.screen}
      title={t('settings.importExport')}
    >
      {locked ? (
        <SecretPrompt
          visible={erasing}
          title={t('data.eraseConfirm')}
          hint={t('data.eraseConfirmHint')}
          confirmLabel={t('data.erase')}
          destructive
          onCancel={() => setErasing(false)}
          onConfirm={erase}
        />
      ) : (
        <CustomConfirm
          visible={erasing}
          title={t('data.eraseConfirm')}
          hint={t('data.eraseConfirmHint')}
          confirmLabel={t('data.erase')}
          cancelLabel={t('common.cancel')}
          destructive
          onCancel={() => setErasing(false)}
          onConfirm={erase}
        />
      )}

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
              void run('import', async () => {
                const picked = await pickDatabase();
                console.log('[data] picked', picked?.uri);
                if (!picked) return null;

                const summary = await importBluecoins(picked);
                if (summary.baseCurrency) {
                  await setBaseCurrency(summary.baseCurrency);
                }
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
              void run('restore', async () => {
                const picked = await pickDatabase();
                console.log('[data] picked', picked?.uri);
                if (!picked) return null;

                await restoreBackup(picked);
                return reloadAfterRestore() ? null : t('data.restoreRestart');
              })
            }
          />
        </CustomSection>

        <CustomSection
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
        </CustomSection>

        <CustomSection title={t('data.eraseTitle')} hint={t('data.eraseHint')}>
          <Button
            variant="destructive"
            disabled={busy}
            label={t('data.erase')}
            onPress={() => setErasing(true)}
          />
        </CustomSection>

        {busy ? <CustomLoader size={32} /> : null}
      </View>
    </DrawerScreen>
  );
};

export default ImportExportScreen;
