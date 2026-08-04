/**
 * The tab bar sits below the screen's own coordinate space. Anything anchored
 * to the bottom of a tab screen and lifted above the keyboard has to subtract
 * this, or it clears the keyboard by exactly a tab bar's worth of empty space.
 */
export const TAB_BAR_CONTENT_HEIGHT = 58;
