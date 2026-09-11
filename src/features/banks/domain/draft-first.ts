export const DRAFT_FIRST_KEY = 'transactions.bankDraftFirst';

export const draftFirst = (stored: string | null): boolean =>
  stored === null || stored === '' ? true : stored === 'true';
