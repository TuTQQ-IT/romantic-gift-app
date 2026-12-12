// Pure layout for framed photos shown at their natural size.
// A photo is only scaled down when the screen is too small, never up.
// Up to `maxCount` photos share the row when they still fit without having to
// shrink much more than a single photo would.

export const FRAME_BORDER = 12; // px of frame on every side of a photo
export const FRAME_GAP = 28; // px between frames
export const SCREEN_MARGIN = 56; // px kept free around the row
export const MAX_PER_ROW = 2; // most photos on one page
export const MIN_SHRINK_RATIO = 0.7; // a row of k must keep >= 70% of the single-photo scale

// Laptop and desktop screens keep more free space left and right of the row.
export const DESKTOP_MIN_WIDTH = 1024; // px: from this width the screen counts as a laptop or PC
export const DESKTOP_SIDE_SHARE = 0.1; // side margin as a share of the screen width
export const DESKTOP_SIDE_MAX = 240; // px: the side margin stops growing here

const positive = (n) => (Number.isFinite(n) && n > 0 ? n : 0);

/** Free space, in px, kept on the left and on the right of the row for a screen width. */
export function sideMargin(viewportWidth) {
  const w = positive(viewportWidth);
  if (w < DESKTOP_MIN_WIDTH) return SCREEN_MARGIN;
  return Math.min(DESKTOP_SIDE_MAX, Math.max(SCREEN_MARGIN, w * DESKTOP_SIDE_SHARE));
}

/**
 * Largest scale (<= 1) at which `sizes` fit side by side in the viewport.
 * opts.margin is the free space above and below; opts.marginX is the free
 * space left and right (the same as margin unless given).
 */
export function fitScale(sizes, viewport, opts = {}) {
  const { border = FRAME_BORDER, gap = FRAME_GAP, margin = SCREEN_MARGIN, marginX = margin } = opts;
  const k = sizes.length;
  if (k === 0) return 0;
  const sumW = sizes.reduce((a, s) => a + s.w, 0);
  const maxH = Math.max(...sizes.map((s) => s.h));
  const byWidth = (viewport.w - 2 * marginX - 2 * border * k - gap * (k - 1)) / sumW;
  const byHeight = (viewport.h - 2 * margin - 2 * border) / maxH;
  return Math.max(0, Math.min(1, byWidth, byHeight));
}

/**
 * Choose how many of the candidate photos to show and where to put them.
 * candidates: [{ w, h }] in display order. Returns { count, scale, items }.
 * Each item is the outer frame rectangle plus the inner photo size, in px.
 */
export function layoutRow(candidates, viewport, opts = {}) {
  const {
    border = FRAME_BORDER,
    gap = FRAME_GAP,
    maxCount = MAX_PER_ROW,
    minRatio = MIN_SHRINK_RATIO,
  } = opts;
  const usable = candidates
    .map((c) => ({ w: positive(c.w), h: positive(c.h) }))
    .slice(0, maxCount);
  if (usable.length === 0 || !positive(viewport.w) || !positive(viewport.h)) {
    return { count: 0, scale: 0, items: [] };
  }
  if (usable.some((c) => c.w === 0 || c.h === 0)) {
    return { count: 0, scale: 0, items: [] };
  }

  const single = fitScale(usable.slice(0, 1), viewport, opts);
  let count = 1;
  let scale = single;
  for (let k = 2; k <= usable.length; k++) {
    const s = fitScale(usable.slice(0, k), viewport, opts);
    if (s > 0 && s >= single * minRatio) {
      count = k;
      scale = s;
    }
  }

  const picked = usable.slice(0, count);
  const inner = picked.map((c) => ({ w: c.w * scale, h: c.h * scale }));
  const totalW = inner.reduce((a, p) => a + p.w + 2 * border, 0) + gap * (count - 1);
  let x = (viewport.w - totalW) / 2;
  const items = inner.map((p) => {
    const outerW = p.w + 2 * border;
    const outerH = p.h + 2 * border;
    const item = {
      x,
      y: (viewport.h - outerH) / 2,
      outerW,
      outerH,
      innerW: p.w,
      innerH: p.h,
    };
    x += outerW + gap;
    return item;
  });
  return { count, scale, items };
}
