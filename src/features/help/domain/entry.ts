import type { Href } from 'expo-router';

const FAQ_FROM = 'from';

export const FAQ_FROM_ROUTES = [
  '/',
  '/accounts',
  '/budgets',
  '/reports',
  '/recurring',
  '/storage',
  '/currency',
  '/security',
  '/banks',
  '/ai',
] as const;

export type FaqFrom = (typeof FAQ_FROM_ROUTES)[number];

export const faqLink = (sectionId: string, from?: FaqFrom): Href => ({
  pathname: '/faq/[section]',
  params: from
    ? { section: sectionId, [FAQ_FROM]: from }
    : { section: sectionId },
});

export const faqReturn = (from: unknown): FaqFrom | null =>
  FAQ_FROM_ROUTES.find((one) => one === from) ?? null;
