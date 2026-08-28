import type { Href } from 'expo-router';

export const faqLink = (sectionId: string): Href => ({
  pathname: '/faq/[section]',
  params: { section: sectionId },
});
