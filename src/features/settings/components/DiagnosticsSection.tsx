import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Section } from '@/components/rows/Section';
import { useToast } from '@/components/overlays/Toast';
import { Button } from '@/components/ui/Button';
import type { ExportOutcome } from '@/features/data/domain/destination';
import {
  appVersion,
  emailDiagnostics,
  saveDiagnostics,
} from '@/features/settings/domain/diagnostics';
import { errorName, logger } from '@/lib/log';

const log = logger('app');

export const DiagnosticsSection = () => {
  const { t } = useTranslation();
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  const report = (outcome: ExportOutcome): void => {
    if (outcome.kind === 'saved') {
      toast(t('data.savedTo', { where: outcome.where }), 'success');
    } else if (outcome.kind === 'refused') {
      toast(t('data.folderRefused', { why: outcome.why }), 'error');
    }
  };

  const run = async (task: () => Promise<ExportOutcome>): Promise<void> => {
    setBusy(true);

    try {
      report(await task());
    } catch (failure) {
      log.warn('diagnostics.failed', { error: errorName(failure) });
      toast(t('about.diagnosticsFailed'), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Section title={t('about.diagnostics')}>
      <View className="gap-2 pt-2">
        <Button
          variant="outline"
          disabled={busy}
          label={t('about.diagnosticsEmail')}
          onPress={() =>
            void run(() =>
              emailDiagnostics(
                t('about.diagnosticsSubject', { version: appVersion() }),
              ),
            )
          }
        />
        <Button
          variant="outline"
          disabled={busy}
          label={t('about.diagnosticsSave')}
          onPress={() => void run(saveDiagnostics)}
        />
      </View>
    </Section>
  );
};
