export const AUTO_DRAFT_KEY = 'notices.autoDraft';

export const autoDrafting = (stored: string | null): boolean =>
  stored === null || stored === '' ? true : stored === 'true';
