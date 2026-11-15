export interface NoticeLink {
  packageName: string;
  card: string | null;
  accountId: string;
}

export interface LinkedAccount {
  id: string;
  currency: string;
}

const clean = (card: string | null | undefined): string | null => {
  const held = (card ?? '').trim().replace(/^[*•·]+\s?/u, '');
  if (held.length === 0) return null;

  const digits = held.replace(/\D/gu, '');

  if (/^\d+$/u.test(held)) return digits.length >= 4 ? digits.slice(-4) : null;

  return digits.length >= 2 ? held : null;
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

const same = (one: NoticeLink, other: NoticeLink): boolean =>
  one.packageName === other.packageName &&
  one.card === other.card &&
  (other.card !== null || one.accountId === other.accountId);

export const withLink = (
  links: readonly NoticeLink[],
  link: NoticeLink,
): NoticeLink[] => {
  const held: NoticeLink = { ...link, card: clean(link.card) };

  return [...links.filter((one) => !same(one, held)), held];
};

export const withoutLink = (
  links: readonly NoticeLink[],
  packageName: string,
  card: string | null,
  accountId: string | null = null,
): NoticeLink[] => {
  const wanted = clean(card);

  return links.filter(
    (held) =>
      held.packageName !== packageName ||
      held.card !== wanted ||
      (accountId !== null && held.accountId !== accountId),
  );
};

export const linksFor = (
  links: readonly NoticeLink[],
  packageName: string,
): NoticeLink[] => links.filter((held) => held.packageName === packageName);

const soleAccount = (mine: readonly NoticeLink[]): string | null =>
  mine.length === 1 ? (mine[0]?.accountId ?? null) : null;

const byCurrency = (
  pool: readonly NoticeLink[],
  mine: readonly NoticeLink[],
  currency: string | null,
  accounts: readonly LinkedAccount[],
): string | null | undefined => {
  if (currency === null) return undefined;

  const currencyOf = new Map(accounts.map((one) => [one.id, one.currency]));

  if (!pool.some((one) => currencyOf.has(one.accountId))) return undefined;

  const matched = pool.find(
    (held) => currencyOf.get(held.accountId) === currency,
  )?.accountId;

  return matched ?? soleAccount(mine);
};

const byCardOrBare = (
  byCard: readonly NoticeLink[],
  mine: readonly NoticeLink[],
): string | null => {
  const found = byCard[0] ?? mine.find((one) => one.card === null) ?? null;

  return found?.accountId ?? null;
};

export const accountFor = (
  links: readonly NoticeLink[],
  packageName: string,
  card: string | null,
  {
    currency = null,
    accounts = [],
  }: { currency?: string | null; accounts?: readonly LinkedAccount[] } = {},
): string | null => {
  const wanted = clean(card);
  const mine = linksFor(links, packageName);
  if (mine.length === 0) return null;

  const byCard =
    wanted === null ? [] : mine.filter((one) => one.card === wanted);

  const matched = byCurrency(
    byCard.length > 0 ? byCard : mine,
    mine,
    currency,
    accounts,
  );

  return matched === undefined ? byCardOrBare(byCard, mine) : matched;
};

export const currencyFor = (
  links: readonly NoticeLink[],
  packageName: string,
  accounts: readonly LinkedAccount[],
  baseCurrency: string | null,
): string | null => {
  const currencyOf = new Map(accounts.map((one) => [one.id, one.currency]));

  const held = linksFor(links, packageName)
    .map((one) => currencyOf.get(one.accountId))
    .filter((one): one is string => Boolean(one));

  const only = held.every((one) => one === held[0]) ? held[0] : undefined;

  return only ?? baseCurrency ?? null;
};
