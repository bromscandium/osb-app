export interface DeviceFacts {
  appVersion: string;
  build: string | null;
  androidVersion: string;
  model: string;
}

export const diagnosticsHeader = (facts: DeviceFacts, at: Date): string =>
  [
    `OSB ${facts.appVersion}${facts.build ? ` (${facts.build})` : ''}`,
    `Android ${facts.androidVersion}`,
    `Device ${facts.model}`,
    `Exported ${at.toISOString()}`,
    '',
    '',
  ].join('\n');

export const diagnosticsName = (at: Date): string =>
  `osb-diagnostics-${at.toISOString().slice(0, 19).replace(/[:T]/g, '-')}.txt`;
