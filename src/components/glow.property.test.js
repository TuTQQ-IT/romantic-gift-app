import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { heartDrawScale, heartGlow, glowIntensity } from './VisualizerCard.jsx';

const bassArb = fc.double({ min: 0, max: 1, noNaN: true });

describe('heart scale and glow properties', () => {
  // Feature: audio-reactive-heart-overlay, Property 6: Heart scale is monotone and never exceeds 1.5
  // **Validates: Requirements 6.8, 6.9**
  it('Property 6: heart scale is monotone and never exceeds 1.5', () => {
    fc.assert(
      fc.property(bassArb, bassArb, (x, y) => {
        const a = Math.min(x, y);
        const b = Math.max(x, y);
        expect(heartDrawScale(a)).toBeLessThanOrEqual(heartDrawScale(b));
        for (const v of [a, b]) {
          expect(heartDrawScale(v)).toBeGreaterThanOrEqual(1);
          expect(heartDrawScale(v)).toBeLessThanOrEqual(1.5);
        }
      }),
      { numRuns: 100 },
    );
  });

  it('Property 6: scale and glow exceed their minimums when bass is positive', () => {
    fc.assert(
      fc.property(fc.double({ min: 1e-3, max: 1, noNaN: true }), (b) => {
        expect(heartDrawScale(b)).toBeGreaterThan(1);
        expect(heartGlow(b)).toBeGreaterThan(15);
      }),
      { numRuns: 100 },
    );
  });
});

const timeArb = fc.double({ min: 0, max: 1e5, noNaN: true });

describe('glow intensity properties', () => {
  // Feature: audio-reactive-heart-overlay, Property 7: Glow intensity pulses low when paused and rises with bass
  // **Validates: Requirements 7.6, 7.7**
  it('Property 7: glow intensity pulses low when paused and rises with bass', () => {
    fc.assert(
      fc.property(timeArb, bassArb, bassArb, (t, x, y) => {
        const low = glowIntensity(t, 0);
        expect(low).toBeGreaterThanOrEqual(0.06 - 1e-9);
        expect(low).toBeLessThanOrEqual(0.18 + 1e-9);

        const a = Math.min(x, y);
        const b = Math.max(x, y);
        expect(glowIntensity(t, a)).toBeLessThanOrEqual(glowIntensity(t, b));

        if (b > 0) {
          expect(glowIntensity(t, b)).toBeGreaterThan(0.18);
        }
      }),
      { numRuns: 100 },
    );
  });
});
