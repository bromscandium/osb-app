import type { IconName } from '@/components/icons/names';
import type { TranslationKey } from '@/lib/i18n/keys';

export const accessKinds = ['api', 'notifications', 'manual'] as const;
export type Access = (typeof accessKinds)[number];

export const holdingKinds = ['bank', 'crypto'] as const;
export type Holding = (typeof holdingKinds)[number];

export interface Institution {
  id: string;
  name: string;
  country: string;
  holds: Holding;
  access: Access;
  providerId: string | null;
  icon: IconName;
  hintKey: TranslationKey;
}

const reads = (
  id: string,
  name: string,
  country: string,
  holds: Holding = 'bank',
): Institution => ({
  id,
  name,
  country,
  holds,
  access: 'notifications',
  providerId: null,
  icon: holds === 'crypto' ? 'Bitcoin' : 'Landmark',
  hintKey: 'connections.hintNotifications',
});

export const institutions: readonly Institution[] = [
  {
    id: 'monobank',
    name: 'Monobank',
    country: 'UA',
    holds: 'bank',
    access: 'api',
    providerId: 'monobank',
    icon: 'Monobank',
    hintKey: 'connections.hintMonobank',
  },
  reads('privatbank', 'PrivatBank', 'UA'),
  reads('abank', 'A-Bank', 'UA'),
  reads('oschadbank', 'Oschadbank', 'UA'),
  reads('pumb', 'PUMB', 'UA'),
  reads('izibank', 'izibank', 'UA'),
  reads('sensebank', 'Sense Bank', 'UA'),
  reads('raiffeisen', 'Raiffeisen Bank', 'UA'),
  reads('ukrsibbank', 'UKRSIBBANK', 'UA'),
  reads('csas', 'Česká spořitelna', 'CZ'),
  reads('csob', 'ČSOB', 'CZ'),
  reads('airbank', 'Air Bank', 'CZ'),
  reads('moneta', 'MONETA', 'CZ'),
  reads('komercni', 'Komerční banka', 'CZ'),
  reads('raiffeisencz', 'Raiffeisenbank', 'CZ'),
  reads('unicredit', 'UniCredit', 'EU'),
  reads('slsp', 'Slovenská sporiteľňa', 'SK'),
  reads('vub', 'VÚB banka', 'SK'),
  reads('tatrabanka', 'Tatra banka', 'SK'),
  reads('erste', 'Erste Bank', 'AT'),
  {
    id: 'revolut',
    name: 'Revolut',
    country: 'EU',
    holds: 'bank',
    access: 'notifications',
    providerId: null,
    icon: 'Revolut',
    hintKey: 'connections.hintNotifications',
  },
  { ...reads('wise', 'Wise', 'EU'), icon: 'Wise' as const },
  { ...reads('n26', 'N26', 'EU'), icon: 'N26' as const },
  { ...reads('paypal', 'PayPal', 'EU'), icon: 'PayPal' as const },
  { ...reads('googlepay', 'Google Pay', 'XX'), icon: 'GooglePay' as const },
  {
    id: 'binance',
    name: 'Binance',
    country: 'XX',
    holds: 'crypto',
    access: 'api',
    providerId: 'binance',
    icon: 'Binance',
    hintKey: 'connections.hintBinance',
  },
  {
    id: 'coinbase',
    name: 'Coinbase',
    country: 'XX',
    holds: 'crypto',
    access: 'manual',
    providerId: null,
    icon: 'Coinbase',
    hintKey: 'connections.hintCoinbase',
  },
  reads('cryptocom', 'Crypto.com', 'XX', 'crypto'),
  reads('abnamro', 'ABN AMRO', 'NL'),
  reads('acba', 'ACBA Bank', 'AM'),
  reads('akbank', 'Akbank', 'TR'),
  reads('ameria', 'Ameriabank', 'AM'),
  reads('amio', 'AMIO Bank', 'AM'),
  reads('banka365', '365.bank', 'SK'),
  reads('bankinter', 'Bankinter', 'ES'),
  reads('banknorwegian', 'Bank Norwegian', 'NO'),
  { ...reads('barclays', 'Barclays', 'GB'), icon: 'Barclays' as const },
  reads('bawag', 'BAWAG', 'AT'),
  reads('bbva', 'BBVA', 'ES'),
  reads('belfius', 'Belfius', 'BE'),
  reads('bnpparibasfr', 'BNP Paribas', 'FR'),
  reads('bnpparibaspl', 'BNP Paribas', 'PL'),
  reads('bog', 'Bank of Georgia', 'GE'),
  reads('boursorama', 'BoursoBank', 'FR'),
  reads('brd', 'BRD', 'RO'),
  reads('btpay', 'Banca Transilvania', 'RO'),
  { ...reads('bunq', 'bunq', 'NL'), icon: 'Bunq' as const },
  reads('bybit', 'Bybit', 'AE', 'crypto'),
  { ...reads('caixabank', 'CaixaBank', 'ES'), icon: 'CaixaBank' as const },
  reads('cgd', 'Caixa Geral de Depósitos', 'PT'),
  reads('comdirect', 'comdirect', 'DE'),
  {
    ...reads('commerzbank', 'Commerzbank', 'DE'),
    icon: 'Commerzbank' as const,
  },
  reads('creditagricolefr', 'Credit Agricole', 'FR'),
  reads('danske', 'Danske Bank', 'DK'),
  reads('denizbank', 'DenizBank', 'TR'),
  {
    ...reads('deutschebank', 'Deutsche Bank', 'DE'),
    icon: 'DeutscheBank' as const,
  },
  reads('dkb', 'DKB', 'DE'),
  reads('dnb', 'DNB', 'NO'),
  reads('dskbank', 'DSK Bank', 'BG'),
  reads('fio', 'Fio banka', 'CZ'),
  reads('forte', 'ForteBank', 'KZ'),
  reads('freedom', 'Freedom Bank', 'KZ'),
  reads('garanti', 'Garanti BBVA', 'TR'),
  { ...reads('hsbcuk', 'HSBC UK', 'GB'), icon: 'Hsbc' as const },
  reads('idbank', 'IDBank', 'AM'),
  reads('iko', 'PKO Bank Polski', 'PL'),
  reads('ingde', 'ING', 'DE'),
  reads('ingnl', 'ING', 'NL'),
  reads('ingpl', 'ING Bank Slaski', 'PL'),
  reads('intesa', 'Intesa Sanpaolo', 'IT'),
  reads('isbank', 'Isbank', 'TR'),
  reads('kapitalbank', 'Kapital Bank', 'AZ'),
  reads('kaspi', 'Kaspi', 'KZ'),
  reads('kbc', 'KBC', 'BE'),
  reads('kraken', 'Kraken', 'US', 'crypto'),
  reads('lcl', 'LCL', 'FR'),
  reads('lloyds', 'Lloyds Bank', 'GB'),
  reads('mbank', 'mBank', 'PL'),
  reads('mbankcz', 'mBank', 'CZ'),
  reads('millenniumpl', 'Bank Millennium', 'PL'),
  reads('millenniumpt', 'Millennium bcp', 'PT'),
  reads('monese', 'Monese', 'GB'),
  { ...reads('monzo', 'Monzo', 'GB'), icon: 'Monzo' as const },
  reads('natwest', 'NatWest', 'GB'),
  reads('nlb', 'NLB', 'SI'),
  reads('nordea', 'Nordea', 'FI'),
  reads('otphu', 'OTP Bank', 'HU'),
  reads('otpua', 'OTP Bank', 'UA'),
  reads('pbz', 'PBZ', 'HR'),
  reads('pekao', 'Bank Pekao', 'PL'),
  reads('pivdenny', 'Bank Pivdenny', 'UA'),
  reads('rabobank', 'Rabobank', 'NL'),
  reads('raiffeisenat', 'Raiffeisen', 'AT'),
  reads('santanderes', 'Santander', 'ES'),
  reads('santanderpl', 'Santander', 'PL'),
  reads('santanderuk', 'Santander', 'GB'),
  reads('seb', 'SEB', 'SE'),
  reads('societegenerale', 'Société Générale', 'FR'),
  reads('sparkasse', 'Sparkasse', 'DE'),
  reads('starling', 'Starling Bank', 'GB'),
  reads('swedbank', 'Swedbank', 'SE'),
  reads('taskombank', 'TAScombank', 'UA'),
  reads('tbc', 'TBC Bank', 'GE'),
  reads('ubb', 'UBB', 'BG'),
  reads('ukrgasbank', 'Ukrgasbank', 'UA'),
  reads('unicreditcz', 'UniCredit Bank ČR', 'CZ'),
  reads('velobank', 'VeloBank', 'PL'),
  reads('vrbank', 'VR Banking', 'DE'),
  reads('yapikredi', 'Yapi Kredi', 'TR'),
  reads('ziraat', 'Ziraat Bankasi', 'TR'),
  reads('alior', 'Alior Bank', 'PL'),
  reads('halyk', 'Halyk Bank', 'KZ'),
  reads('swedbanklt', 'Swedbank', 'LT'),
  reads('swedbanklv', 'Swedbank', 'LV'),
  reads('seblv', 'SEB', 'LV'),
  reads('sebee', 'SEB', 'EE'),
  reads('seblt', 'SEB', 'LT'),
  reads('procreditua', 'ProCredit Bank', 'UA'),
];

export const institutionById = (id: string): Institution | null =>
  institutions.find((entry) => entry.id === id) ?? null;

export const connectableNow = (institution: Institution): boolean =>
  institution.access === 'api' && institution.providerId !== null;

export const holdingOf = (institutionId: string | null): Holding =>
  institutions.find((entry) => entry.id === institutionId)?.holds ?? 'bank';

export const NOTICES_TAB = 'notices';

export const apiInstitutions: readonly Institution[] =
  institutions.filter(connectableNow);
