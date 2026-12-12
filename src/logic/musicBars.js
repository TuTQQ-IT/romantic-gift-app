// Pure geometry for the Music_Bar: a single line of equaliser bars.
// Every bar stands on the same baseline (y = VIEW_HEIGHT) and only its top
// moves. Each bar shows one frequency band: bass on the left, treble on the
// right (see spectrumBands.js for the audio side). No React or DOM here.

export const VIEW_WIDTH = 240; // SVG units: a long, low strip
export const VIEW_HEIGHT = 26; // the baseline is at this y
export const VIEW_PADDING = 3; // free space round the bars, for the glow
export const BAR_COUNT = 61; // one bar per frequency band
export const REST_FRACTION = 0.05; // share of the column that is lit with no sound
export const MIN_BAR_HEIGHT = 1.5; // SVG units: a silent bar is still a small stub
const BAR_FILL = 0.56; // bar width as a share of its slot

const clamp01 = (n) => (Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0);

/** Build the fixed bar layout once: equal columns from the left edge to the right. */
export function buildBars(count = BAR_COUNT) {
  const slot = VIEW_WIDTH / count;
  const width = slot * BAR_FILL;
  const bars = [];
  for (let i = 0; i < count; i++) {
    bars.push({
      x: slot * i + (slot - width) / 2,
      width,
      top: 0, // every band can use the full height
      bottom: VIEW_HEIGHT, // every bar stands on the baseline
    });
  }
  return bars;
}

/**
 * Vertical rect of one bar for the level (0..1) of its band. The bottom stays
 * on the baseline; only the top (y) moves. drawHeight is a little longer than
 * height: the drawn rect has round ends, and the extra part hangs below the
 * baseline where MusicBarArt clips it off, which leaves a flat bottom.
 */
export function barRect(bar, level) {
  const v = clamp01(level);
  const full = bar.bottom - bar.top;
  const lit = REST_FRACTION + (1 - REST_FRACTION) * v;
  const height = Math.max(Math.min(MIN_BAR_HEIGHT, full), full * lit);
  return {
    y: bar.bottom - height,
    height,
    drawHeight: height + bar.width / 2,
    opacity: 0.55 + 0.45 * v,
  };
}
