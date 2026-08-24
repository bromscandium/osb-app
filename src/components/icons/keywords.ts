import { isCurrencyIcon, MARK_BY_CURRENCY } from './currency/marks';
import type { IconName, LucideIconName } from './names';

export const ICON_KEYWORDS: Partial<Record<LucideIconName, string>> = {
  Wallet: 'wallet purse money cash',
  Banknote: 'banknote bill cash money note',
  Coins: 'coins change cash money',
  CreditCard: 'credit card debit bank payment',
  PiggyBank: 'piggy bank savings save deposit',
  Vault: 'vault safe deposit savings',
  Landmark: 'bank landmark branch institution',
  HandCoins: 'loan lend borrow debt salary pay',
  Receipt: 'receipt bill invoice cheque',
  TrendingUp: 'investment stocks growth profit chart',
  Target: 'goal target plan aim',
  ChartPie: 'chart report budget split statistics',
  Scale: 'balance scale correction adjust',
  DollarSign: 'dollar usd currency money',
  Euro: 'euro eur currency money',
  PoundSterling: 'pound sterling gbp currency',
  JapaneseYen: 'yen jpy currency',
  IndianRupee: 'rupee inr currency',
  SwissFranc: 'franc chf currency',
  TurkishLira: 'lira try currency',
  RussianRuble: 'ruble rub currency',
  PhilippinePeso: 'peso php currency',
  SaudiRiyal: 'riyal sar currency',
  Bitcoin: 'bitcoin btc crypto currency',

  House: 'home house rent mortgage flat living',
  UtensilsCrossed: 'food restaurant eating dinner lunch cafe',
  ShoppingCart: 'groceries supermarket shopping food store',
  ShoppingBag: 'shopping purchase clothes mall retail',
  Shirt: 'clothes clothing shirt laundry wear',
  Pill: 'pharmacy medicine pills drugs health',
  HeartPulse: 'health doctor hospital medical clinic',
  Cross: 'hospital medical emergency aid',
  Baby: 'baby child kids nursery family',
  PawPrint: 'pet dog cat animal vet',
  Gift: 'gift present birthday holiday charity',
  GraduationCap: 'education school study course university',
  Dumbbell: 'gym sport fitness training exercise',
  Music: 'music concert audio subscription',
  Clapperboard: 'cinema movie film entertainment',
  Gamepad2: 'games gaming console entertainment',
  Sparkles: 'beauty cosmetics salon cleaning',
  Wrench: 'repair service maintenance tools fix',
  Zap: 'electricity power energy utilities',
  Wifi: 'internet wifi broadband connection',
  Phone: 'phone call telephone mobile bill',
  Smartphone: 'phone mobile smartphone device',
  Briefcase: 'work job business salary office',
  Users: 'family friends people shared group',

  Car: 'car auto vehicle driving transport',
  Bus: 'bus transport commute public ticket',
  Train: 'train rail metro transport ticket',
  Plane: 'plane flight travel airport trip',
  Fuel: 'fuel petrol gas diesel station',
  Globe: 'travel world global abroad country',
  Bell: 'notification alert reminder bell',

  Monobank: 'monobank mono bank ukraine',
  Binance: 'binance crypto exchange trading',
  Coinbase: 'coinbase crypto exchange wallet',
  Revolut: 'revolut bank card',
  Wise: 'wise transferwise transfer bank',
  N26: 'n26 bank card',
  PayPal: 'paypal payment online',
  GoogleDrive: 'google drive cloud backup storage',
  Dropbox: 'dropbox cloud backup storage',
  OneDrive: 'onedrive microsoft cloud backup storage',

  Shapes: 'other misc shapes category',
  Tags: 'tag tags label',
  BookOpen: 'book note reading education',
  FileText: 'document file note paper draft',
  Paperclip: 'attachment file clip receipt',
  CalendarDays: 'calendar date schedule month',
  Repeat: 'recurring repeat subscription regular',
  Archive: 'archive storage box keep',
  ArchiveRestore: 'restore unarchive recover',
  DatabaseBackup: 'backup database export data',
  Cloud: 'cloud sync storage online',
  Lock: 'lock security private locked',
  KeyRound: 'key password secret access',
  Fingerprint: 'fingerprint biometrics unlock security',
  ShieldCheck: 'security shield protection safe',
  Palette: 'colour color theme appearance paint',
  Settings: 'settings preferences options gear',
  SlidersHorizontal: 'settings filters adjust controls',
  LayoutDashboard: 'dashboard overview layout home',
  Bot: 'assistant bot ai robot chat',
  Mic: 'voice microphone record speak',
  Info: 'info help about question',
  ArrowLeftRight: 'transfer exchange move between',
  ArrowDownLeft: 'income incoming received in',
  ArrowUpRight: 'expense outgoing spent out',
};

const CODES_BY_MARK = Object.entries(MARK_BY_CURRENCY).reduce<
  Record<string, string[]>
>((held, [code, mark]) => {
  held[mark] = [...(held[mark] ?? []), code];

  return held;
}, {});

const spaced = (name: string): string =>
  name.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/-/g, ' ');

export const wordsFor = (name: IconName): string => {
  if (isCurrencyIcon(name))
    return `${spaced(name)} ${(CODES_BY_MARK[name] ?? []).join(' ')}`;

  return `${spaced(name)} ${ICON_KEYWORDS[name] ?? ''}`;
};

export const iconsMatching = (
  options: readonly IconName[],
  query: string,
): readonly IconName[] => {
  const needle = query.trim().toLowerCase();
  if (!needle) return options;

  const words = needle.split(/\s+/);

  return options.filter((name) => {
    const haystack = wordsFor(name).toLowerCase();

    return words.every((word) => haystack.includes(word));
  });
};
