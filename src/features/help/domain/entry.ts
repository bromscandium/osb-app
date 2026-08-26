export const FAQ_FROM = 'from';

export const faqLink = (sectionId: string, from?: string): string =>
  from
    ? `/faq/${sectionId}?${FAQ_FROM}=${encodeURIComponent(from)}`
    : `/faq/${sectionId}`;

export const faqReturn = (from: unknown): string | null =>
  typeof from === 'string' && from.startsWith('/') ? from : null;
