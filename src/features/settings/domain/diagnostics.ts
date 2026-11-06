import Constants from 'expo-constants';
import { File, Paths } from 'expo-file-system';
import * as MailComposer from 'expo-mail-composer';
import { Platform } from 'react-native';

import {
  deliver,
  type ExportOutcome,
} from '@/features/data/domain/destination';
import { logger } from '@/lib/log';
import { diagnosticsHeader, diagnosticsName } from '@/lib/log/header';
import { readLogText } from '@/lib/log/sink';
import { buildLine, shownVersion } from './build-line';
import { readBuild } from '@modules/osb-build';

const MIME = 'text/plain';
const log = logger('app');

const androidFacts = (): { androidVersion: string; model: string } => {
  const constants = Platform.constants as {
    Release?: string;
    Model?: string;
  };

  return {
    androidVersion: constants.Release ?? String(Platform.Version),
    model: constants.Model ?? 'unknown',
  };
};

export const appVersion = (): string =>
  shownVersion(readBuild(), Constants.expoConfig?.version);

const writeDiagnostics = (): File => {
  const now = new Date();

  log.info('diagnostics.export');

  const header = diagnosticsHeader(
    {
      appVersion: appVersion(),
      build: buildLine(readBuild(), Constants.expoConfig?.extra?.codename),
      ...androidFacts(),
    },
    now,
  );

  const file = new File(Paths.cache, diagnosticsName(now));
  if (file.exists) file.delete();
  file.create();
  file.writeSync(header + readLogText());

  return file;
};

export const emailDiagnostics = async (
  subject: string,
): Promise<ExportOutcome> => {
  const file = writeDiagnostics();

  if (!(await MailComposer.isAvailableAsync())) {
    return deliver(file, MIME, 'share');
  }

  const result = await MailComposer.composeAsync({
    recipients: [],
    subject,
    attachments: [file.uri],
  });

  return result.status === MailComposer.MailComposerStatus.CANCELLED
    ? { kind: 'cancelled' }
    : { kind: 'shared' };
};

export const saveDiagnostics = (): Promise<ExportOutcome> =>
  deliver(writeDiagnostics(), MIME, 'folder');
