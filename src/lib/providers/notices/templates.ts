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

const leading = (words: string): RegExp =>
  new RegExp(
    `${CURRENCY}?\\s*${MONEY}\\s*${CURRENCY}?\\s*(?:${words})${CARD}${TAIL}`,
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

interface PlainBank {
  institutionId: string;
  packages: readonly string[];
  defaultCurrency: string;
}

const PLAIN: readonly PlainBank[] = [
  {
    institutionId: 'oschadbank',
    packages: ['ua.oschadbank.flumo'],
    defaultCurrency: 'UAH',
  },
  {
    institutionId: 'pumb',
    packages: ['com.fuib.android.spot.online'],
    defaultCurrency: 'UAH',
  },
  {
    institutionId: 'izibank',
    packages: ['ua.izibank.app'],
    defaultCurrency: 'UAH',
  },
  {
    institutionId: 'sensebank',
    packages: ['ua.alfabank.mobile.android'],
    defaultCurrency: 'UAH',
  },
  {
    institutionId: 'raiffeisen',
    packages: ['ua.raiffeisen.myraif', 'ua.aval.dbo.client.android'],
    defaultCurrency: 'UAH',
  },
  {
    institutionId: 'ukrsibbank',
    packages: ['com.ukrsibbank.uso.android'],
    defaultCurrency: 'UAH',
  },
  {
    institutionId: 'csob',
    packages: ['cz.csob.smart'],
    defaultCurrency: 'CZK',
  },
  {
    institutionId: 'airbank',
    packages: ['cz.airbank.android'],
    defaultCurrency: 'CZK',
  },
  {
    institutionId: 'moneta',
    packages: ['cz.moneta.smartbanka'],
    defaultCurrency: 'CZK',
  },
  {
    institutionId: 'komercni',
    packages: ['cz.kb.ndb', 'eu.inmite.prj.kb.mobilbank'],
    defaultCurrency: 'CZK',
  },
  {
    institutionId: 'raiffeisencz',
    packages: ['cz.rb.app.smartphonebanking'],
    defaultCurrency: 'CZK',
  },
  {
    institutionId: 'slsp',
    packages: ['sk.slsp.georgego'],
    defaultCurrency: 'EUR',
  },
  {
    institutionId: 'vub',
    packages: ['sk.vub.mobile', 'sk.vub.banking'],
    defaultCurrency: 'EUR',
  },
  {
    institutionId: 'erste',
    packages: ['at.erstebank.george'],
    defaultCurrency: 'EUR',
  },
  {
    institutionId: 'wise',
    packages: ['com.transferwise.android'],
    defaultCurrency: 'EUR',
  },
  {
    institutionId: 'n26',
    packages: ['de.number26.android'],
    defaultCurrency: 'EUR',
  },
  {
    institutionId: 'paypal',
    packages: ['com.paypal.android.p2pmobile'],
    defaultCurrency: 'EUR',
  },
];

const BOUGHT = [
  'You bought',
  'Bought',
  'Purchase of',
  'Your purchase of',
  'Sent',
  'You sent',
  'Withdrawal of',
  'Withdrew',
].join('|');

const SOLD = [
  'You sold',
  'Sold',
  'You received',
  'Received',
  'Deposit of',
  'Deposited',
  'Reward',
  'Earned',
].join('|');

const CRYPTO: readonly PlainBank[] = [
  {
    institutionId: 'coinbase',
    packages: ['com.coinbase.android'],
    defaultCurrency: 'USD',
  },
  {
    institutionId: 'binance',
    packages: ['com.binance.dev'],
    defaultCurrency: 'USD',
  },
  {
    institutionId: 'cryptocom',
    packages: ['co.mona.android'],
    defaultCurrency: 'USD',
  },
];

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
    packages: ['ua.com.abank', 'ua.abank24.mobile'],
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
        match: after(
          'You spent|Payment of|Card payment|Payment to|Sent to|Spent',
        ),
        direction: 'expense',
        ...GROUPS,
      },
      {
        match: leading('spent|paid|sent|charged'),
        direction: 'expense',
        ...GROUPS,
      },
      {
        match: after(
          'You received|Received|Top-?up of|Money added|Refund of|From',
        ),
        direction: 'income',
        ...GROUPS,
      },
      {
        match: leading('received|added|refunded'),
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
  ...PLAIN.map((bank): NoticeTemplate => ({
    institutionId: bank.institutionId,
    packages: bank.packages,
    defaultCurrency: bank.defaultCurrency,
    patterns: [
      { match: after(EARNED), direction: 'income', ...GROUPS },
      { match: after(SPENT), direction: 'expense', ...GROUPS },
    ],
  })),
  ...CRYPTO.map((app): NoticeTemplate => ({
    institutionId: app.institutionId,
    packages: app.packages,
    defaultCurrency: app.defaultCurrency,
    patterns: [
      { match: after(SOLD), direction: 'income', ...GROUPS },
      { match: after(BOUGHT), direction: 'expense', ...GROUPS },
    ],
  })),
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
