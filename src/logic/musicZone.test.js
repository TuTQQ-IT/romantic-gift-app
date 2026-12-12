import { describe, it, expect } from 'vitest';
import {
  BAR_BOTTOM,
  BAR_MAX_WIDTH,
  ZONE_GAP,
  musicBarSize,
  musicZoneHeight,
} from './musicZone.js';

describe('musicBarSize', () => {
  it('is capped on wide screens and follows the width on narrow ones', () => {
    expect(musicBarSize({ w: 1920, h: 1080 }).width).toBe(BAR_MAX_WIDTH);
    expect(musicBarSize({ w: 400, h: 800 }).width).toBeCloseTo(248);
  });

  it('stays inside the screen', () => {
    for (const w of [320, 390, 768, 1366, 1920, 3840]) {
      expect(musicBarSize({ w, h: 900 }).width).toBeLessThanOrEqual(w);
      expect(musicBarSize({ w, h: 400 }).width).toBeLessThanOrEqual(w);
    }
  });

  it('is a long, low strip', () => {
    const { width, height } = musicBarSize({ w: 1920, h: 1080 });
    expect(width / height).toBeGreaterThan(6);
  });

  it('is shorter on a short screen', () => {
    expect(musicBarSize({ w: 844, h: 390 }).width).toBeLessThan(musicBarSize({ w: 844, h: 900 }).width);
  });
});

describe('musicZoneHeight', () => {
  it('has room for the bar, the bottom gap and the top gap', () => {
    const viewport = { w: 1920, h: 1080 };
    const { height } = musicBarSize(viewport);
    expect(musicZoneHeight(viewport)).toBeCloseTo(BAR_BOTTOM + height + ZONE_GAP);
  });

  it('handles a missing or invalid size', () => {
    expect(musicZoneHeight({ w: 0, h: 0 })).toBe(BAR_BOTTOM + ZONE_GAP);
    expect(musicZoneHeight({ w: NaN, h: NaN })).toBe(BAR_BOTTOM + ZONE_GAP);
  });
});
