import {
  drainNotices,
  learningNotices,
  learnNotices,
  noticesAvailable,
  noticesGranted,
  openNoticeSettings,
  watchNoticesFrom,
  installedApps,
} from '@modules/osb-notices';

import { forgetUnread, keepNotices } from '@/lib/db/repositories/notices';
import { parseNotice } from '@/lib/providers/notices/parse';
import { readSetting, writeSetting } from '@/lib/db/repositories/settings';
import { noticeBanks } from '@/lib/providers/notices/banks';
import { normaliseToIso } from '@/lib/time';
import {
  readLinks,
  withLink,
  withoutLink,
  writeLinks,
  type NoticeLink,
} from '@/features/notifications/domain/links';

const OWN_PACKAGES = 'notices.packages';

export const builtInPackages = (): string[] => [
  ...new Set(noticeBanks.flatMap((template) => [...template.packages])),
];

export const ownPackages = async (): Promise<string[]> => {
  const stored = await readSetting(OWN_PACKAGES);
  if (!stored) return [];

  const read: unknown = JSON.parse(stored);

  return Array.isArray(read)
    ? read.filter((one) => typeof one === 'string')
    : [];
};

export const noticePackages = async (): Promise<string[]> => [
  ...new Set([...builtInPackages(), ...(await ownPackages())]),
];

export const takePackage = async (packageName: string): Promise<void> => {
  const held = await ownPackages();
  if (held.includes(packageName)) return;

  await writeSetting(OWN_PACKAGES, JSON.stringify([...held, packageName]));
  await armCatcher();
};

export const catcherReady = (): boolean => noticesAvailable();

export const catcherGranted = (): boolean => noticesGranted();

export const askForNotices = (): void => openNoticeSettings();

export const armCatcher = async (): Promise<void> => {
  watchNoticesFrom(await noticePackages());
};

export const startLearning = (): void => {
  learnNotices(true);
};

export const stopLearning = (): void => {
  learnNotices(false);
};

export const learning = (): boolean => learningNotices();

export const collectNotices = async (): Promise<number> => {
  const open = learning();
  const reads = (notice: {
    packageName: string;
    title: string;
    text: string;
    postedAt: string;
  }): boolean => open || parseNotice(notice, noticeBanks) !== null;

  if (!open) await forgetUnread((row) => !reads({ ...row, text: row.body }));

  const caught = await drainNotices();
  if (caught.length === 0) return 0;

  const known = new Set(await noticePackages());
  const twice = new Set<string>();

  const rows = caught
    .filter((notice) => known.has(notice.packageName) || open)
    .filter((notice) => {
      const key = `${notice.packageName}|${notice.title}|${notice.text}`;
      if (twice.has(key)) return false;

      twice.add(key);

      return true;
    })
    .filter((notice) =>
      reads({
        packageName: notice.packageName,
        title: notice.title,
        text: notice.text,
        postedAt: new Date(notice.postedAt).toISOString(),
      }),
    )
    .map((notice) => ({
      packageName: notice.packageName,
      title: notice.title,
      body: notice.text,
      postedAt:
        normaliseToIso(new Date(notice.postedAt).toISOString()) ??
        new Date(notice.postedAt).toISOString(),
    }));

  return keepNotices(rows);
};

const OWN_LINKS = 'notices.links';

export const installedBanks = (): string[] => installedApps(builtInPackages());

export const noticeLinks = async (): Promise<NoticeLink[]> =>
  readLinks(await readSetting(OWN_LINKS));

export const linkNotices = async (link: NoticeLink): Promise<void> => {
  await writeSetting(
    OWN_LINKS,
    writeLinks(withLink(await noticeLinks(), link)),
  );
};

export const unlinkNotices = async (
  packageName: string,
  card: string | null,
  accountId: string | null = null,
): Promise<void> => {
  await writeSetting(
    OWN_LINKS,
    writeLinks(withoutLink(await noticeLinks(), packageName, card, accountId)),
  );
};

export const dropPackage = async (packageName: string): Promise<void> => {
  const held = await ownPackages();

  await writeSetting(
    OWN_PACKAGES,
    JSON.stringify(held.filter((one) => one !== packageName)),
  );

  await writeSetting(
    OWN_LINKS,
    writeLinks(
      (await noticeLinks()).filter((link) => link.packageName !== packageName),
    ),
  );

  await armCatcher();
};
