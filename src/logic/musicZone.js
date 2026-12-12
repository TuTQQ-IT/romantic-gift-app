// Size of the music bar and of the strip it sits in, at the bottom of the
// Gift_Screen. The real sizes come from CSS (--bar-width and --music-zone in
// styles.css). This file repeats the same numbers so the photo layout can keep
// the strip free where the browser cannot measure it. Keep the two in sync.
import { VIEW_HEIGHT, VIEW_PADDING, VIEW_WIDTH } from './musicBars.js';

export const BAR_WIDTH_SHARE = 0.62; // share of the screen width
export const BAR_MAX_WIDTH = 900; // px
// Short screens (landscape phones) get a shorter bar, so the strip stays low.
export const SHORT_SCREEN_HEIGHT = 480; // px
export const BAR_WIDTH_SHARE_SHORT = 0.44;
export const BAR_MAX_WIDTH_SHORT = 520; // px
export const BAR_BOTTOM = 16; // px between the bar and the bottom edge
export const ZONE_GAP = 14; // px of free space above the bar

const positive = (n) => (Number.isFinite(n) && n > 0 ? n : 0);

/** Width and height of the bar, in px. The bar itself never changes size. */
export function musicBarSize(viewport) {
  const w = positive(viewport.w);
  const short = positive(viewport.h) <= SHORT_SCREEN_HEIGHT;
  const width = short
    ? Math.min(w * BAR_WIDTH_SHARE_SHORT, BAR_MAX_WIDTH_SHORT)
    : Math.min(w * BAR_WIDTH_SHARE, BAR_MAX_WIDTH);
  const height = (width * (VIEW_HEIGHT + 2 * VIEW_PADDING)) / (VIEW_WIDTH + 2 * VIEW_PADDING);
  return { width, height };
}

/** Height of the strip kept free for the bar, in px. */
export function musicZoneHeight(viewport) {
  return BAR_BOTTOM + musicBarSize(viewport).height + ZONE_GAP;
}
