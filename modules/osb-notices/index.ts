import { requireOptionalNativeModule } from 'expo';

export interface CaughtNotice {
  packageName: string;
  title: string;
  text: string;
  postedAt: number;
}

export interface PhoneApp {
  packageName: string;
  label: string;
}

interface NoticesNative {
  granted: () => boolean;
  openSettings: () => boolean;
  watch: (packages: readonly string[]) => boolean;
  watched: () => string[];
  installed: (packages: readonly string[]) => string[];
  learn: (on: boolean) => boolean;
  learning: () => boolean;
  waiting: () => number;
  drain: () => Promise<CaughtNotice[]>;
  icon: (packageName: string) => Promise<string | null>;
  launchable: () => Promise<PhoneApp[]>;
}

const native = requireOptionalNativeModule<NoticesNative>('OsbNotices');

export const noticesAvailable = (): boolean => native !== null;

export const noticesGranted = (): boolean => native?.granted() ?? false;

export const openNoticeSettings = (): void => {
  native?.openSettings();
};

export const watchNoticesFrom = (packages: readonly string[]): void => {
  native?.watch(packages);
};

export const watchedNoticePackages = (): string[] => native?.watched() ?? [];

export const installedApps = (packages: readonly string[]): string[] =>
  native?.installed(packages) ?? [];

export const learnNotices = (on: boolean): boolean =>
  native?.learn(on) ?? false;

export const learningNotices = (): boolean => native?.learning() ?? false;

export const noticesWaiting = (): number => native?.waiting() ?? 0;

export const drainNotices = async (): Promise<CaughtNotice[]> =>
  (await native?.drain()) ?? [];

export const appIcon = async (packageName: string): Promise<string | null> =>
  (await native?.icon(packageName)) ?? null;

export const launchableApps = async (): Promise<PhoneApp[]> =>
  (await native?.launchable()) ?? [];
