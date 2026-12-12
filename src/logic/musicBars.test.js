import { describe, it, expect } from 'vitest';
import {
  BAR_COUNT,
  MIN_BAR_HEIGHT,
  REST_FRACTION,
  VIEW_HEIGHT,
  VIEW_WIDTH,
  barRect,
  buildBars,
} from './musicBars.js';

describe('buildBars', () => {
  const bars = buildBars();

  it('makes an evenly spaced, mirrored row of bars inside the view box', () => {
    expect(bars).toHaveLength(BAR_COUNT);
    for (let i = 0; i < bars.length; i++) {
      const mirror = bars[bars.length - 1 - i];
      expect(bars[i].x + bars[i].width / 2 + (mirror.x + mirror.width / 2)).toBeCloseTo(VIEW_WIDTH, 5);
      expect(bars[i].x).toBeGreaterThanOrEqual(0);
      expect(bars[i].x + bars[i].width).toBeLessThanOrEqual(VIEW_WIDTH);
      if (i > 0) expect(bars[i].x).toBeGreaterThan(bars[i - 1].x + bars[i - 1].width);
    }
  });

  it('stands every bar on the same baseline and gives each the full height', () => {
    for (const b of bars) {
      expect(b.bottom).toBe(VIEW_HEIGHT);
      expect(b.top).toBe(0);
    }
  });
});

describe('barRect', () => {
  const bar = { x: 0, width: 1, top: 4, bottom: 24 };

  it('grows upward from a fixed bottom and never passes the top of its column', () => {
    const quiet = barRect(bar, 0);
    const loud = barRect(bar, 1);
    expect(loud.height).toBeCloseTo(20);
    expect(loud.y).toBeCloseTo(4);
    expect(loud.y).toBeLessThan(quiet.y);
    // The bottom is the same at every level: only the top moves.
    for (const level of [0, 0.25, 0.5, 0.75, 1]) {
      const r = barRect(bar, level);
      expect(r.y + r.height).toBeCloseTo(24);
      expect(r.drawHeight).toBeCloseTo(r.height + bar.width / 2);
    }
    expect(loud.opacity).toBeGreaterThan(quiet.opacity);
  });

  it('is a small stub with no sound', () => {
    const quiet = barRect(bar, 0);
    expect(quiet.height).toBeCloseTo(Math.max(MIN_BAR_HEIGHT, 20 * REST_FRACTION));
    expect(quiet.height).toBeLessThan(20 * 0.2);
  });

  it('follows the level in between', () => {
    expect(barRect(bar, 0.5).height).toBeGreaterThan(barRect(bar, 0.25).height);
    expect(barRect(bar, 0.5).height).toBeLessThan(barRect(bar, 0.75).height);
  });

  it('keeps a minimum height and ignores bad levels', () => {
    expect(barRect({ ...bar, top: 23, bottom: 24 }, 0).height).toBe(1);
    expect(barRect(bar, NaN).height).toBe(barRect(bar, 0).height);
    expect(barRect(bar, -3).height).toBe(barRect(bar, 0).height);
    expect(barRect(bar, 99).height).toBe(barRect(bar, 1).height);
  });
});
