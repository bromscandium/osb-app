type Load = () => Promise<unknown>;

const PAGES: readonly Load[] = [
  () => import('@/features/accounts/screens/AccountsScreen'),
  () => import('@/features/categories/screens/CategoriesScreen'),
  () => import('@/features/tags/screens/TagsScreen'),
  () => import('@/features/items/screens/ItemsScreen'),
  () => import('@/features/banks/screens/BanksScreen'),
  () => import('@/features/data/screens/DataScreen'),
  () => import('@/features/transactions/screens/TransactionSettingsScreen'),
  () => import('@/features/rates/screens/CurrencyScreen'),
  () => import('@/features/security/screens/SecurityScreen'),
  () => import('@/features/notifications/screens/NotificationsScreen'),
  () => import('@/features/appearance/screens/AppearanceScreen'),
  () => import('@/features/settings/screens/LanguageScreen'),
  () => import('@/features/help/screens/HelpSectionsScreen'),
  () => import('@/features/ai/screens/AiSetupScreen'),
  () => import('@/features/settings/screens/AboutScreen'),
  () => import('@/features/settings/screens/ApiKeysScreen'),
  () => import('@/features/accounts/screens/AccountTypesScreen'),
  () => import('@/features/budgets/screens/BudgetsScreen'),
  () => import('@/features/recurring/screens/RecurringScreen'),
  () => import('@/features/transactions/screens/NewTransactionScreen'),
  () => import('@/features/transactions/screens/ViewTransactionScreen'),
];

let started = false;

const next = (at: number): void => {
  const load = PAGES[at];
  if (!load) return;

  void load().then(
    () => setTimeout(() => next(at + 1), 0),
    () => setTimeout(() => next(at + 1), 0),
  );
};

const SETTLE_MS = 1_200;

export const warmRoutes = (): void => {
  if (started) return;

  started = true;

  setTimeout(() => next(0), SETTLE_MS);
};
