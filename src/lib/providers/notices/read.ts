import { readAmount } from './amount';
import type { Direction, Reading } from './types';

const SYMBOLS: Readonly<Record<string, string>> = {
  '₴': 'UAH',
  грн: 'UAH',
  '€': 'EUR',
  $: 'USD',
  '£': 'GBP',
  '₾': 'GEL',
  '₺': 'TRY',
  '₸': 'KZT',
  '₼': 'AZN',
  '₪': 'ILS',
  '₹': 'INR',
  zł: 'PLN',
  Kč: 'CZK',
  Ft: 'HUF',
  lei: 'RON',
  лв: 'BGN',
  kr: 'SEK',
  din: 'RSD',
};

const SYMBOL = String.raw`₴|€|\$|£|₾|₺|₸|₼|₪|₹|грн|zł|Kč|Ft|lei|лв|kr|din`;

const CODES = [
  'UAH',
  'EUR',
  'USD',
  'GBP',
  'PLN',
  'CZK',
  'SEK',
  'NOK',
  'DKK',
  'CHF',
  'HUF',
  'RON',
  'BGN',
  'RSD',
  'TRY',
  'GEL',
  'AMD',
  'AZN',
  'KZT',
  'MDL',
  'ILS',
  'INR',
  'JPY',
  'CNY',
  'CAD',
  'AUD',
  'BAM',
  'MKD',
  'ALL',
  'ISK',
  'AED',
  'SAR',
  'EGP',
  'THB',
  'VND',
  'IDR',
  'KRW',
  'SGD',
  'HKD',
  'NZD',
  'MXN',
  'BRL',
  'ZAR',
  'UZS',
  'KGS',
  'TJS',
  'TMT',
  'MNT',
  'PHP',
  'MYR',
];

const CODE = CODES.join('|');
const DIGITS = String.raw`\d[\d\s  .,']*\d|\d`;

const MONEY = new RegExp(
  String.raw`(?<![\p{L}\d])([-+−–])?\s*(?:(${SYMBOL}|${CODE})\s*)?((?:${DIGITS}))\s*(${SYMBOL}|${CODE})?`,
  'gu',
);

const CARD_WORD =
  /(?:картк\w*|карт\w*|card|kart\w*|karc\w*|kaart|carte|carta|tarjeta)\W{0,8}([*•·]{0,2}\d{4})(?!\d)/iu;

const MASK_CHARS = String.raw`[*•·xX]`;

const MASKED = new RegExp(
  String.raw`(?<![\d*•·xX])(\d{1,6}${MASK_CHARS}{1,6}\d{2,6}|${MASK_CHARS}{1,4}\s?\d{2,6})(?![\d*•·xX])`,
  'u',
);

const TAIL_WORDS = [
  'Баланс',
  'Залишок',
  'Кешбек',
  'Кешбэк',
  'Кэшбек',
  'Комісія',
  'Комиссия',
  'Кред\\.?\\s*л[иі]м[иі]т',
  'Бонус',
  'Бал',
  'Komisiia',
  'Komissia',
  'Kred\\.?\\s*limit',
  'Cashback',
  'Balance',
  'Available',
  'Доступно',
  'Zostatok',
  'Zůstatek',
  'Poplatek',
  'Bonus',
  'Limit',
  'Saldo',
  'Kurs',
  'Курс',
  'Rate',
  'Fee',
  'Bal',
  'Dostupno',
  'Dostypno',
  'Ostatok',
  'Zalyshok',
  'Balans',
  'Avl',
  'Detali',
  'Kredytnyi limit',
  'Kesbek',
  'Cashbek',
  'Dostupna suma',
  'Vlasni koshty',
  'Utrymano',
  'Kredytnyi',
  'Guthaben',
  'Sold',
  'Saldo del',
  'Bal\\.Bonus',
  'Konta atlikums',
  'Dostupnyj ostatok',
  'Galutinis likutis',
  'atlikums',
  'likutis',
  'Detalas',
  'Detales',
]
  .sort((one, other) => other.length - one.length)
  .join('|');

const TAIL = new RegExp(
  String.raw`(?:${TAIL_WORDS})\s*[.:=]?\s*[-+]?\s*(?:${SYMBOL})?\s*(?:${DIGITS})\s*(?:${SYMBOL}|${CODE})?`,
  'giu',
);

const EMOJI =
  /[\u{1F000}-\u{1FAFF}\u{2190}-\u{21FF}\u{2300}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}║│¦]/gu;

const CLOCK = /(?<![\d:])\d{1,2}:\d{2}(?::\d{2})?(?![\d:])/gu;
const DATE = /(?<![\d.])\d{1,2}[./]\d{1,2}[./]\d{2,4}(?![\d.])/gu;

const EARNED_WORDS = [
  'Зарахування',
  'Зарахован\\w*',
  'Поповнення',
  'Пополнение',
  'Popovnennia',
  'Popolnenie',
  'Отримано',
  'Надходження',
  'Зарплата',
  'Переказ від',
  'Credited',
  'Received',
  'Incoming',
  'Deposit',
  'Refund',
  'Top-?up',
  'Payout',
  'Gutschrift',
  'Eingang',
  'Připsání',
  'Pripísanie',
  'Wpływ',
  'Zasilenie',
  'Încasare',
  'Ontvangen',
  'Recebido',
  'Ingreso',
  'Reçu',
  'Gelen',
  'Zarahovano',
  'zarahovano',
  'Postupila',
  'Popolnen',
  'Zarahuvannia',
  'Nadhodzhennia',
  'Perekaz vid',
  'Zarplata',
  'Postupilo',
  'primit',
  'recibido',
  'erhalten',
  'ricevuto',
  'otrzyman\\w*',
  'Отримали',
  'Зараховано',
  'Zarakhuvannia',
  'Narahovano',
  'Nadijshlo',
  'Incoming transaction',
  'Przelew przych\\w*',
  'Wpłata',
  'Від:',
  'От:',
  'Проценти',
  'Відсотки',
  'на рахунок кешбеку',
  'Sanemejs',
  'Saņēmējs',
  'Maksatajs',
  'Maksātājs',
  'Moketojas',
  'atgriezts',
  'ieskaitits',
  'NAUDAS IEMAKSA',
  'Ieskaitījums',
].join('|');

const SPENT_WORDS = [
  'Оплата',
  'Oplata',
  'Списання',
  'Списание',
  'Spisanie',
  'Покупка',
  'Зняття',
  'Zniattia',
  'Витрата',
  'Платіж',
  'Payment',
  'Purchase',
  'Paid',
  'Spent',
  'Withdrawal',
  'Debited',
  'Charged',
  'Zahlung',
  'Abbuchung',
  'Platba',
  'Platnosť',
  'Płatność',
  'Wypłata',
  'Plată',
  'Betaling',
  'Pagamento',
  'Pago',
  'Paiement',
  'Ödeme',
  'Spysano',
  'Splacheno',
  'Avtoryzovano',
  'Avtorizovano',
  'Kupivlya',
  'Kupivlia',
  'Pokupka',
  'Snyatiye',
  'Zniattia hotivky',
  'Gotivka',
  'Platezh',
  'Plateni',
  'Platizh',
  'Oplacheno',
  'plătit',
  'pagado',
  'bezahlt',
  'pagato',
  'zapłac\\w*',
  'сплачено',
  'витрачено',
  'utracen',
  'Outgoing transaction',
  'Przelew wych\\w*',
  'Perekaz na kartku',
  'Perekaz',
  'Переказ на',
  'samaksāts',
  'samaksats',
  'PIRKUMS',
  'Pirkums',
  'NAUDAS IZSN',
  'has been sent',
  'nusiųsta',
  'apmokėta',
].join('|');

const EARNED = new RegExp(`(?:${EARNED_WORDS})`, 'iu');
const SPENT = new RegExp(`(?:${SPENT_WORDS})`, 'iu');
const TOLD_WORD = new RegExp(`(?:${EARNED_WORDS}|${SPENT_WORDS})`, 'giu');

const FILLER_WORDS = 'at|to|from|of|in|for|by|the|a|you|your|на|в|у|до|від|з';

const FILLER = new RegExp(
  `^(?:(?:${FILLER_WORDS})\\b[\\s.,·:-]*)+|(?:[\\s.,·:-]*\\b(?:${FILLER_WORDS}))+$`,
  'giu',
);

const MONIES = [...new Set([...Object.values(SYMBOLS), ...CODES])].join('|');

const STRAY_MONEY = new RegExp(
  `^(?:(?:\\b(?:${MONIES})\\b|${SYMBOL})[\\s.,·:-]*)+|(?:[\\s.,·:-]*(?:\\b(?:${MONIES})\\b|${SYMBOL}))+$`,
  'gu',
);

const currencyOf = (token: string | undefined, fallback: string): string => {
  const clean = token?.trim() ?? '';
  if (clean.length === 0) return fallback;

  return (
    SYMBOLS[clean] ??
    (/^[A-Za-z]{3}$/.test(clean) ? clean.toUpperCase() : fallback)
  );
};

const bareDigits = (mask: string): string => mask.replace(/^[*•·]+\s?/u, '');

export const cardIn = (text: string): string | null => {
  const held = MASKED.exec(text)?.[1] ?? CARD_WORD.exec(text)?.[1] ?? null;

  return held === null ? null : bareDigits(held);
};

interface Money {
  sign: string | null;
  amount: number;
  currency: string | null;
  at: number;
  length: number;
}

const moneyIn = (text: string): Money[] => {
  const found: Money[] = [];

  for (const one of text.matchAll(MONEY)) {
    const amount = readAmount(one[3] ?? '');
    if (amount === null) continue;

    const token = one[2] ?? one[4];
    const currency = token ? currencyOf(token, '') : '';

    found.push({
      sign: one[1] ?? null,
      amount,
      currency: currency.length === 0 ? null : currency,
      at: one.index,
      length: one[0].length,
    });
  }

  return found;
};

const directionOf = (text: string, sign: string | null): Direction | null => {
  if (sign === '+') return 'income';
  if (sign !== null) return 'expense';
  if (EARNED.test(text)) return 'income';
  if (SPENT.test(text)) return 'expense';

  return null;
};

const merchantIn = (text: string): string | null => {
  const clean = text
    .replace(MASKED, ' ')
    .replace(CARD_WORD, ' ')
    .replace(TAIL, ' ')
    .replace(CLOCK, ' ')
    .replace(DATE, ' ')
    .replace(MONEY, ' ')
    .replace(EMOJI, ' ')
    .replace(/[()]/gu, ' ')
    .replace(/\s+/gu, ' ')
    .replace(TOLD_WORD, ' ')
    .replace(/\s+/gu, ' ')
    .trim()
    .replace(FILLER, ' ')
    .replace(/\s+/gu, ' ')
    .trim()
    .replace(STRAY_MONEY, ' ')
    .replace(/\s+/gu, ' ')
    .replace(/^[\s.,;:–—·-]+|[\s.,;:–—·-]+$/gu, '')
    .trim();

  return clean.length >= 2 ? clean.slice(0, 60) : null;
};

const inBrackets = (text: string, money: Money): boolean =>
  text.slice(Math.max(0, money.at - 2), money.at + 1).includes('(');

const leadIn = (spent: readonly Money[]): Money | undefined => {
  const at = spent.findIndex((one) => one.currency !== null);
  return spent[at === -1 ? 0 : at];
};

const accountIn = (
  body: string,
  spent: readonly Money[],
  first: Money,
): Pick<Reading, 'accountAmount' | 'accountCurrency'> => {
  const second = spent[spent.indexOf(first) + 1];
  const account = second && inBrackets(body, second) ? second : null;
  return {
    accountAmount: account?.amount ?? null,
    accountCurrency: account?.currency ?? null,
  };
};

export const readNotice = (
  title: string,
  text: string,
  fallbackCurrency: string,
): Reading | null => {
  const whole = `${title} ${text}`.replace(/\s+/gu, ' ').trim();

  const card = cardIn(whole);
  const carded = whole.replace(MASKED, ' ').replace(CARD_WORD, ' ');
  const tailless = carded.replace(TAIL, ' ');
  const body = tailless.replace(CLOCK, ' ').replace(DATE, ' ');

  const spent = moneyIn(body);
  const first = leadIn(spent);
  if (!first) return null;

  const direction = directionOf(body, first.sign);
  const told = tailless.length !== carded.length;
  if (direction === null && card === null && !told) return null;

  return {
    direction: direction ?? 'expense',
    amount: first.amount,
    currency: first.currency ?? fallbackCurrency,
    ...accountIn(body, spent, first),
    merchant: merchantIn(text) ?? merchantIn(title),
    card,
  };
};
