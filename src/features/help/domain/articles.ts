import type { IconName } from '@/components/icons/names';
import type { TranslationKey } from '@/lib/i18n/keys';

export interface HelpArticle {
  id: string;
  icon: IconName;
  title: TranslationKey;
  summary: TranslationKey;
  body: TranslationKey;
  androidOnly?: boolean;
}

export interface HelpSection {
  id: string;
  icon: IconName;
  title: TranslationKey;
  articles: readonly HelpArticle[];
}

const article = (
  section: string,
  id: string,
  icon: IconName,
  androidOnly = false,
): HelpArticle => ({
  id,
  androidOnly,
  icon,
  title: `faq.${section}.${id}.title` as TranslationKey,
  summary: `faq.${section}.${id}.summary` as TranslationKey,
  body: `faq.${section}.${id}.body` as TranslationKey,
});

export const HELP_SECTIONS: readonly HelpSection[] = [
  {
    id: 'doing',
    icon: 'BookOpen',
    title: 'settings.faq',
    articles: [
      article('doing', 'writing', 'Receipt'),
      article('doing', 'accounts', 'Wallet'),
      article('doing', 'categories', 'Shapes'),
      article('doing', 'tags', 'Tags'),
      article('doing', 'appearance', 'Palette'),
      article('doing', 'sheets', 'SlidersHorizontal'),
      article('doing', 'security', 'ShieldCheck'),
    ],
  },
  {
    id: 'money',
    icon: 'Receipt',
    title: 'transactions.title',
    articles: [
      article('money', 'micros', 'Coins'),
      article('money', 'split', 'ChartPie'),
      article('money', 'transfer', 'ArrowLeftRight'),
      article('money', 'fees', 'Percent'),
      article('money', 'names', 'Tags'),
      article('money', 'items', 'ShoppingBag'),
      article('money', 'receipts', 'Camera'),
      article('money', 'sources', 'FileUp'),
    ],
  },
  {
    id: 'accounts',
    icon: 'Wallet',
    title: 'tabs.accounts',
    articles: [
      article('accounts', 'types', 'Shapes'),
      article('accounts', 'opening', 'Scale'),
      article('accounts', 'archive', 'Archive'),
    ],
  },
  {
    id: 'currency',
    icon: 'Coins',
    title: 'currency.title',
    articles: [
      article('currency', 'base', 'Globe'),
      article('currency', 'rhythm', 'RefreshCw'),
      article('currency', 'frozen', 'Lock'),
      article('currency', 'own', 'KeyRound'),
    ],
  },
  {
    id: 'data',
    icon: 'DatabaseBackup',
    title: 'data.title',
    articles: [
      article('data', 'backups', 'ArchiveRestore'),
      article('data', 'import', 'ArrowDownLeft'),
      article('data', 'formats', 'FileText'),
      article('data', 'sealed', 'KeyRound'),
    ],
  },
  {
    id: 'security',
    icon: 'ShieldCheck',
    title: 'settings.security',
    articles: [
      article('security', 'lock', 'Lock'),
      article('security', 'apk', 'Info', true),
      article('security', 'diagnostics', 'FileText'),
      article('security', 'widgets', 'LayoutDashboard', true),
    ],
  },
  {
    id: 'notices',
    icon: 'Landmark',
    title: 'tabs.banks',
    articles: [
      article('notices', 'banks', 'Landmark', true),
      article('notices', 'monobank', 'Monobank'),
      article('notices', 'binance', 'Binance'),
      article('notices', 'background', 'RefreshCw'),
      article('notices', 'becomes', 'Bell', true),
    ],
  },
  {
    id: 'budgets',
    icon: 'Target',
    title: 'budgets.title',
    articles: [
      article('budgets', 'setting', 'Target'),
      article('budgets', 'counting', 'Scale'),
    ],
  },
  {
    id: 'reports',
    icon: 'ChartPie',
    title: 'tabs.reports',
    articles: [
      article('reports', 'period', 'CalendarDays'),
      article('reports', 'counts', 'ChartPie'),
      article('reports', 'tabs', 'LayoutDashboard'),
    ],
  },
  {
    id: 'rhythm',
    icon: 'Repeat',
    title: 'settings.recurring',
    articles: [
      article('rhythm', 'recurring', 'Repeat'),
      article('rhythm', 'widget', 'Mic', true),
    ],
  },
  {
    id: 'ai',
    icon: 'Bot',
    title: 'settings.ai',
    articles: [
      article('ai', 'sees', 'BookOpen'),
      article('ai', 'modes', 'Sparkles'),
      article('ai', 'key', 'KeyRound'),
      article('ai', 'kept', 'DatabaseBackup'),
      article('ai', 'wrong', 'Info'),
    ],
  },
];

export const sectionById = (
  id: string,
  sections: readonly HelpSection[] = HELP_SECTIONS,
): HelpSection | null => sections.find((section) => section.id === id) ?? null;

export const articleById = (
  sectionId: string,
  articleId: string,
): HelpArticle | null =>
  sectionById(sectionId)?.articles.find((entry) => entry.id === articleId) ??
  null;

export const helpSectionsFor = (android: boolean): readonly HelpSection[] =>
  HELP_SECTIONS.map((section) => ({
    ...section,
    articles: section.articles.filter((entry) => android || !entry.androidOnly),
  }));
