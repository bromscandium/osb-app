import { readAmount } from './amount';
import type {
  Notice,
  NoticePattern,
  NoticeTemplate,
  ParsedNotice,
} from './types';

const SYMBOLS: Readonly<Record<string, string>> = {
  '₴': 'UAH',
  грн: 'UAH',
  '€': 'EUR',
  $: 'USD',
  '£': 'GBP',
  '₾': 'GEL',
  '₺': 'TRY',
  zł: 'PLN',
  Kč: 'CZK',
};

export const currencyFrom = (
  token: string | null,
  fallback: string,
): string => {
  const clean = token?.trim() ?? '';
  if (clean.length === 0) return fallback;

  const mapped = SYMBOLS[clean];
  if (mapped) return mapped;

  return /^[A-Za-z]{3}$/.test(clean) ? clean.toUpperCase() : fallback;
};

const group = (
  found: RegExpExecArray,
  indices: readonly number[],
): string | null => {
  for (const index of indices) {
    const value = found[index];

    if (typeof value === 'string' && value.trim().length > 0) {
      return value.trim();
    }
  }

  return null;
};

const CARD_WORD =
  /(?:картк\w*|карт\w*|card|kart\w*|karc\w*|kaart|carte|carta|tarjeta)\W{0,8}(?:\*{0,2})(\d{4})(?!\d)/iu;

const MASKED = /[*•·]{1,4}\s?(\d{4})(?!\d)/u;

export const cardIn = (text: string): string | null =>
  CARD_WORD.exec(text)?.[1] ?? MASKED.exec(text)?.[1] ?? null;

const against = (
  notice: Notice,
  template: NoticeTemplate,
  pattern: NoticePattern,
  body: string,
): ParsedNotice | null => {
  const found = pattern.match.exec(body);
  if (!found) return null;

  const amount = readAmount(group(found, [pattern.amount]) ?? '');
  if (amount === null) return null;

  return {
    institutionId: template.institutionId,
    direction: pattern.direction,
    amount,
    currency: currencyFrom(
      group(found, pattern.currency),
      template.defaultCurrency,
    ),
    merchant: group(found, pattern.merchant),
    card: group(found, pattern.card) ?? cardIn(body),
    occurredAt: notice.postedAt,
    source: body,
  };
};

export const templateFor = (
  notice: Notice,
  templates: readonly NoticeTemplate[],
): NoticeTemplate | null =>
  templates.find((template) =>
    template.packages.includes(notice.packageName),
  ) ?? null;

const readWith = (
  notice: Notice,
  template: NoticeTemplate,
): ParsedNotice | null => {
  const body = `${notice.title} ${notice.text}`.replace(/\s+/g, ' ').trim();

  for (const pattern of template.patterns) {
    const parsed = against(notice, template, pattern, body);
    if (parsed) return parsed;
  }

  return null;
};

const genericIn = (
  templates: readonly NoticeTemplate[],
): NoticeTemplate | null =>
  templates.find((template) => template.packages.length === 0) ?? null;

export const parseNotice = (
  notice: Notice,
  templates: readonly NoticeTemplate[],
): ParsedNotice | null => {
  const template = templateFor(notice, templates);
  const named = template ? readWith(notice, template) : null;

  if (named) return named;

  const generic = genericIn(templates);

  return generic ? readWith(notice, generic) : null;
};

export const parseAnyNotice = (
  notice: Notice,
  templates: readonly NoticeTemplate[],
): ParsedNotice | null => {
  for (const template of templates) {
    const parsed = readWith(notice, template);
    if (parsed) return parsed;
  }

  return null;
};
