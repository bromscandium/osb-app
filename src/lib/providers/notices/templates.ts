import type { NoticeTemplate } from './types';

const MONEY = String.raw`([\d][\d\s   .,']*)`;
const CURRENCY = String.raw`(UAH|USD|EUR|PLN|CZK|GBP|GEL|TRY|₴|грн|€|\$|£|zł|Kč)`;
const TAIL = String.raw`(?:[.,]?\s*(?:в|у|на|at|to|from|у магазині)?\s*([^.,;]{2,40}))?`;
const CARD = String.raw`(?:\D{0,12}(\*{0,2}\d{4}))?`;

const after = (words: string): RegExp =>
  new RegExp(
    `(?:${words})\\D{0,24}?${CURRENCY}?\\s*${MONEY}\\s*${CURRENCY}?${CARD}${TAIL}`,
    'i',
  );

const GROUPS = {
  amount: 2,
  currency: [1, 3],
  card: [4],
  merchant: [5],
} as const;

export const GENERIC_ID = 'generic';

const SPENT = [
  'Оплата',
  'Списання',
  'Покупка',
  'Зняття',
  'Витрата',
  'Платіж',
  'Оплаченo',
  'Payment',
  'Purchase',
  'Paid',
  'Spent',
  'Withdrawal',
  'Debited',
  'Charged',
  'Card transaction',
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
].join('|');

const EARNED = [
  'Зарахування',
  'Поповнення',
  'Отримано',
  'Переказ від',
  'Надходження',
  'Credited',
  'Received',
  'Incoming',
  'Deposit',
  'Refund',
  'Top-up',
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
].join('|');

export const noticeTemplates: readonly NoticeTemplate[] = [
  {
    institutionId: 'monobank',
    packages: ['com.ftband.mono'],
    defaultCurrency: 'UAH',
    patterns: [
      {
        match: after('Оплата|Списання|Покупка|Зняття'),
        direction: 'expense',
        ...GROUPS,
      },
      {
        match: after('Зарахування|Поповнення|Переказ від'),
        direction: 'income',
        ...GROUPS,
      },
    ],
  },
  {
    institutionId: 'privatbank',
    packages: ['ua.privatbank.ap24'],
    defaultCurrency: 'UAH',
    patterns: [
      {
        match: after('Оплата|Списання|Покупка|Зняття готівки'),
        direction: 'expense',
        ...GROUPS,
      },
      {
        match: after('Зарахування|Поповнення|Отримано'),
        direction: 'income',
        ...GROUPS,
      },
    ],
  },
  {
    institutionId: 'abank',
    packages: ['ua.abank24.mobile'],
    defaultCurrency: 'UAH',
    patterns: [
      {
        match: after('Оплата|Списання|Покупка'),
        direction: 'expense',
        ...GROUPS,
      },
      {
        match: after('Зарахування|Поповнення'),
        direction: 'income',
        ...GROUPS,
      },
    ],
  },
  {
    institutionId: 'revolut',
    packages: ['com.revolut.revolut'],
    defaultCurrency: 'EUR',
    patterns: [
      {
        match: after('You spent|Payment of|Card payment|Spent'),
        direction: 'expense',
        ...GROUPS,
      },
      {
        match: after('You received|Received|Top-?up of|Money added'),
        direction: 'income',
        ...GROUPS,
      },
    ],
  },
  {
    institutionId: 'tatrabanka',
    packages: ['eu.tatrabanka.mtb'],
    defaultCurrency: 'EUR',
    patterns: [
      {
        match: after('Platba kartou|Platba|Výber|Úhrada'),
        direction: 'expense',
        ...GROUPS,
      },
      {
        match: after('Pripísanie|Prijatá platba|Vklad'),
        direction: 'income',
        ...GROUPS,
      },
    ],
  },
  {
    institutionId: 'unicredit',
    packages: ['com.unicredit', 'cz.unicreditbank.mobile'],
    defaultCurrency: 'EUR',
    patterns: [
      {
        match: after('Payment|Card transaction|Platba|Purchase'),
        direction: 'expense',
        ...GROUPS,
      },
      {
        match: after('Credit|Incoming|Pripsání|Received'),
        direction: 'income',
        ...GROUPS,
      },
    ],
  },
  {
    institutionId: GENERIC_ID,
    packages: [],
    defaultCurrency: 'UAH',
    patterns: [
      { match: after(EARNED), direction: 'income', ...GROUPS },
      { match: after(SPENT), direction: 'expense', ...GROUPS },
    ],
  },
];
