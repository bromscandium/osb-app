import type { Href } from 'expo-router';

export const faqLink = (sectionId: string): Href => ({
  pathname: '/faq/[section]',
  params: { section: sectionId },
});

export const topicLink = (sectionId: string): Href => ({
  pathname: '/help/[section]',
  params: { section: sectionId },
});

export const articleLink = (
  topic: boolean,
  sectionId: string,
  articleId: string,
): Href =>
  topic
    ? {
        pathname: '/help/[section]/[article]',
        params: { section: sectionId, article: articleId },
      }
    : {
        pathname: '/faq/[section]/[article]',
        params: { section: sectionId, article: articleId },
      };

export const inTopicBranch = (pathname: string): boolean =>
  pathname.startsWith('/help');
