/**
 * The app's spacing scale, in one place.
 *
 * Screens compose these rather than choosing their own padding, so a change to
 * the rhythm is a change to this file and not a sweep through every screen.
 * Values are Tailwind classes because that is what the components consume;
 * the numeric equivalents are in comments for the few places that need pixels.
 */
export const LAYOUT = {
  /** Horizontal padding for page content. 16px */
  screenX: 'px-4',
  /** Vertical padding for page content. 16px */
  screenY: 'py-4',
  /** Between cards and major sections. 16px */
  sectionGap: 'gap-4',
  /** Between fields inside a card. 12px */
  fieldGap: 'gap-3',
  /** Between inline elements, such as an icon and its label. 8px */
  inlineGap: 'gap-2',
  /** Vertical padding of a list row. 12px */
  rowY: 'py-3',
  /** Padding for a page body, both axes. */
  screen: 'px-4 py-4',
} as const;

export const SPACE = {
  screenX: 16,
  screenY: 16,
  section: 16,
  field: 12,
  inline: 8,
} as const;
