import type { Href } from 'expo-router';

const FAQ_FROM = 'from';

export const faqLink = (sectionId: string, from?: string): Href => ({
  pathname: '/faq/[section]',
  params: from
    ? { section: sectionId, [FAQ_FROM]: from }
    : { section: sectionId },
});

export const faqReturn = (from: unknown): Href | null =>
  typeof from === 'string' && from.startsWith('/')
    ?  
      (from as Href)
    : null;
