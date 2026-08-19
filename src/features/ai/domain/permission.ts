export const NEEDS_WRITE = 'NEEDS-WRITE';

export const writeRule = (): string =>
  [
    'You cannot write anything down in this mode.',
    `If the person asks you to record, add, save or change a transaction, answer with ${NEEDS_WRITE} and nothing else.`,
    'Answer questions about figures as usual.',
  ].join('\n');

export const writeWanted = (reply: string): boolean =>
  reply
    .trim()
    .replace(/[.!\s"'`]+$/g, '')
    .toUpperCase()
    .endsWith(NEEDS_WRITE);
