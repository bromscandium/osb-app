const SCREEN_X = 'px-4';
const SCREEN_Y = 'py-4';

const CLEARS_FLOATING_CHROME = 'pb-32';

export const LAYOUT = {
  screenX: SCREEN_X,

  screenY: SCREEN_Y,

  sectionGap: 'gap-4',

  fieldGap: 'gap-3',

  inlineGap: 'gap-2',

  rowY: 'py-3',

  screen: `${SCREEN_X} ${SCREEN_Y}`,

  listContent: `${SCREEN_X} ${CLEARS_FLOATING_CHROME}`,

  card: 'px-5 py-5',
} as const;

export const SPACE = {
  screenX: 16,
  screenY: 16,
  section: 16,
  field: 12,
  inline: 8,
} as const;
