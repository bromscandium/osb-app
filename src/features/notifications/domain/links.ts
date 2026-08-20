export interface NoticeLink {
  packageName: string;
  card: string | null;
  accountId: string;
}

const clean = (card: string | null | undefined): string | null => {
  const digits = (card ?? '').replace(/\D/g, '');

  return digits.length >= 4 ? digits.slice(-4) : null;
};

export const readLinks = (stored: string | null): NoticeLink[] => {
  if (!stored) return [];

  let read: unknown;

  try {
    read = JSON.parse(stored);
  } catch {
    return [];
  }

  if (!Array.isArray(read)) return [];

  return read.flatMap((one) => {
    if (typeof one !== 'object' || one === null) return [];

    const held = one as Partial<NoticeLink>;

    return typeof held.packageName === 'string' &&
      typeof held.accountId === 'string' &&
      held.packageName.length > 0 &&
      held.accountId.length > 0
      ? [
          {
            packageName: held.packageName,
            card: clean(held.card),
            accountId: held.accountId,
          },
        ]
      : [];
  });
};

export const writeLinks = (links: readonly NoticeLink[]): string =>
  JSON.stringify(links);

export const withLink = (
  links: readonly NoticeLink[],
  link: NoticeLink,
): NoticeLink[] => {
  const card = clean(link.card);
  const rest = links.filter(
    (held) => held.packageName !== link.packageName || held.card !== card,
  );

  return [...rest, { ...link, card }];
};

export const withoutLink = (
  links: readonly NoticeLink[],
  packageName: string,
  card: string | null,
): NoticeLink[] => {
  const wanted = clean(card);

  return links.filter(
    (held) => held.packageName !== packageName || held.card !== wanted,
  );
};

export const accountFor = (
  links: readonly NoticeLink[],
  packageName: string,
  card: string | null,
): string | null => {
  const wanted = clean(card);
  const mine = links.filter((held) => held.packageName === packageName);

  const exact =
    wanted === null
      ? null
      : (mine.find((held) => held.card === wanted)?.accountId ?? null);

  return exact ?? mine.find((held) => held.card === null)?.accountId ?? null;
};
