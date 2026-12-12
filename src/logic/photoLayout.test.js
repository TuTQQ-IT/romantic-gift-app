import { describe, it, expect } from 'vitest';
import {
  DESKTOP_MIN_WIDTH,
  DESKTOP_SIDE_MAX,
  FRAME_BORDER,
  FRAME_GAP,
  MAX_PER_ROW,
  SCREEN_MARGIN,
  fitScale,
  layoutRow,
  sideMargin,
} from './photoLayout.js';

const screen = { w: 1920, h: 1080 };

describe('fitScale', () => {
  it('never scales up', () => {
    expect(fitScale([{ w: 200, h: 100 }], screen)).toBe(1);
  });

  it('shrinks a large photo so it fits inside the margins', () => {
    const s = fitScale([{ w: 3000, h: 4000 }], screen);
    expect(s).toBeLessThan(1);
    expect(4000 * s + 2 * FRAME_BORDER).toBeLessThanOrEqual(screen.h - 2 * SCREEN_MARGIN + 1e-6);
  });
});

describe('layoutRow', () => {
  it('keeps a small photo at its natural size', () => {
    const { count, scale, items } = layoutRow([{ w: 600, h: 400 }], screen);
    expect(count).toBe(1);
    expect(scale).toBe(1);
    expect(items[0].innerW).toBe(600);
    expect(items[0].innerH).toBe(400);
  });

  it('shows two small photos together when they fit, and never more than two', () => {
    const photo = { w: 400, h: 500 };
    expect(MAX_PER_ROW).toBe(2);
    const { count, scale, items } = layoutRow([photo, photo, photo, photo], screen);
    expect(count).toBe(2);
    expect(items).toHaveLength(2);
    expect(scale).toBe(1);
  });

  it('shows one big photo alone when a row would shrink it too much', () => {
    const wide = { w: 4000, h: 2500 };
    expect(layoutRow([wide, wide, wide], screen).count).toBe(1);
  });

  it('shows several tall photos on a wide screen', () => {
    const tall = { w: 3000, h: 4000 };
    expect(layoutRow([tall, tall, tall], screen).count).toBeGreaterThan(1);
  });

  it('keeps everything inside the viewport, centred, without overlap', () => {
    const photo = { w: 700, h: 900 };
    const { items } = layoutRow([photo, photo, photo], screen);
    for (let i = 0; i < items.length; i++) {
      expect(items[i].x).toBeGreaterThanOrEqual(0);
      expect(items[i].x + items[i].outerW).toBeLessThanOrEqual(screen.w);
      expect(items[i].y).toBeGreaterThanOrEqual(0);
      expect(items[i].y + items[i].outerH).toBeLessThanOrEqual(screen.h);
      if (i > 0) {
        expect(items[i].x - (items[i - 1].x + items[i - 1].outerW)).toBeCloseTo(FRAME_GAP);
      }
    }
    const left = items[0].x;
    const right = screen.w - (items[items.length - 1].x + items[items.length - 1].outerW);
    expect(left).toBeCloseTo(right);
  });

  it('handles empty, unknown and invalid sizes', () => {
    expect(layoutRow([], screen).count).toBe(0);
    expect(layoutRow([{ w: 0, h: 0 }], screen).count).toBe(0);
    expect(layoutRow([{ w: 100, h: 100 }], { w: 0, h: 0 }).count).toBe(0);
  });

  it('keeps the row inside a wider side margin and still centred', () => {
    const photo = { w: 700, h: 900 };
    const marginX = 200;
    const { items } = layoutRow([photo, photo, photo], screen, { marginX });
    const left = items[0].x;
    const last = items[items.length - 1];
    const right = screen.w - (last.x + last.outerW);
    expect(left).toBeGreaterThanOrEqual(marginX - 1e-6);
    expect(right).toBeGreaterThanOrEqual(marginX - 1e-6);
    expect(left).toBeCloseTo(right);
  });
});

describe('side margins', () => {
  it('uses the normal margin below laptop width', () => {
    expect(sideMargin(390)).toBe(SCREEN_MARGIN);
    expect(sideMargin(DESKTOP_MIN_WIDTH - 1)).toBe(SCREEN_MARGIN);
    expect(sideMargin(0)).toBe(SCREEN_MARGIN);
    expect(sideMargin(NaN)).toBe(SCREEN_MARGIN);
  });

  it('uses a wider margin on laptop and desktop screens, up to a limit', () => {
    expect(sideMargin(DESKTOP_MIN_WIDTH)).toBeGreaterThan(SCREEN_MARGIN);
    expect(sideMargin(1366)).toBeCloseTo(136.6);
    expect(sideMargin(1920)).toBeCloseTo(192);
    expect(sideMargin(3840)).toBe(DESKTOP_SIDE_MAX);
    for (let w = DESKTOP_MIN_WIDTH; w < 4000; w += 100) {
      expect(sideMargin(w + 100)).toBeGreaterThanOrEqual(sideMargin(w));
    }
  });

  it('a wider side margin only limits the width, not the height', () => {
    const tall = [{ w: 300, h: 4000 }];
    expect(fitScale(tall, screen, { marginX: 300 })).toBe(fitScale(tall, screen));
    const wide = [{ w: 4000, h: 300 }];
    const s = fitScale(wide, screen, { marginX: 300 });
    expect(s).toBeLessThan(fitScale(wide, screen));
    expect(4000 * s + 2 * FRAME_BORDER).toBeCloseTo(screen.w - 2 * 300);
  });
});
