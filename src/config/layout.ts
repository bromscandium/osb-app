export const TAB_BAR_CONTENT_HEIGHT = 58;

const TAB_BAR_ICON = 22;
const TAB_BAR_PADDING = 19;

export const tabBarHeight = (fontScale: number, lineHeight: number): number =>
  Math.max(
    TAB_BAR_CONTENT_HEIGHT,
    Math.ceil(
      (TAB_BAR_ICON + TAB_BAR_PADDING) * Math.max(1, fontScale) +
        lineHeight * fontScale,
    ),
  );

export const ISLAND_GAP = 40;
export const IOS_ISLAND_GAP = 16;
