import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import {
  barHeights,
  barEnvelope,
  BAR_MIN_HEIGHT_FRACTION,
  BAR_MAX_HEIGHT_FRACTION,
} from './VisualizerCard.jsx';

describe('spectrum bars', () => {
  // Feature: audio-reactive-heart-overlay, Property 8: Spectrum bars are mirrored, bounded and of the right count
  // **Validates: Requirements 8.1, 8.3, 8.6, 8.7**
  it('Property 8: Spectrum bars are mirrored, bounded and of the right count', () => {
    fc.assert(
      fc.property(
        fc.uint8Array({ minLength: 0, maxLength: 512 }),
        fc.double({ min: 1, max: 4000, noNaN: true }),
        (data, height) => {
          const h = barHeights(data, height);
          const n = h.length;
          const min = BAR_MIN_HEIGHT_FRACTION * height;
          const max = BAR_MAX_HEIGHT_FRACTION * height;
          const eps = 1e-9 * height;
          expect(n).toBeGreaterThanOrEqual(60);
          expect(n).toBeLessThanOrEqual(80);
          for (let i = 0; i < n; i++) {
            expect(h[i]).toBe(h[n - 1 - i]);
            expect(h[i]).toBeGreaterThanOrEqual(min - eps);
            expect(h[i]).toBeLessThanOrEqual(max + eps);
          }
        },
      ),
      { numRuns: 100 },
    );
  });

  // **Validates: Requirements 8.7**
  it('Property 8: all-zero data gives every bar the minimum height', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 512 }),
        fc.double({ min: 1, max: 4000, noNaN: true }),
        (len, height) => {
          const h = barHeights(new Uint8Array(len), height);
          const min = BAR_MIN_HEIGHT_FRACTION * height;
          for (const v of h) expect(v).toBeCloseTo(min, 9);
        },
      ),
      { numRuns: 100 },
    );
  });
});

describe('spectrum bar monotonicity', () => {
  // Feature: audio-reactive-heart-overlay, Property 9: Higher spectrum data never lowers a bar
  // **Validates: Requirements 8.5**
  it('Property 9: Higher spectrum data never lowers a bar', () => {
    fc.assert(
      fc.property(
        fc.uint8Array({ minLength: 0, maxLength: 512 }),
        fc.array(fc.integer({ min: 0, max: 255 }), { minLength: 512, maxLength: 512 }),
        fc.double({ min: 1, max: 4000, noNaN: true }),
        (a, deltas, height) => {
          const b = Uint8Array.from(a, (v, i) => Math.min(255, v + deltas[i]));
          const ha = barHeights(a, height);
          const hb = barHeights(b, height);
          expect(hb.length).toBe(ha.length);
          for (let i = 0; i < ha.length; i++) {
            expect(ha[i]).toBeLessThanOrEqual(hb[i] + 1e-9 * height);
          }
        },
      ),
      { numRuns: 100 },
    );
  });
});

describe('spectrum bar envelope', () => {
  // Feature: audio-reactive-heart-overlay, Property 10: Bars taper toward the centre and the edges
  // **Validates: Requirements 8.4**
  it('Property 10: Bars taper toward the centre and the edges', () => {
    fc.assert(
      fc.property(fc.integer({ min: 60, max: 80 }), (n) => {
        const env = Array.from({ length: n }, (_, i) => barEnvelope(i, n));
        const c = (n - 1) / 2;

        // Edges are zero, nothing exceeds 1 or drops below 0.
        expect(env[0]).toBe(0);
        expect(env[n - 1]).toBe(0);
        for (const v of env) {
          expect(v).toBeGreaterThanOrEqual(0);
          expect(v).toBeLessThanOrEqual(1);
        }

        // Middle: exactly zero for odd counts, within one bar of zero for even counts.
        if (n % 2 === 1) {
          expect(env[(n - 1) / 2]).toBe(0);
        } else {
          expect(env[n / 2 - 1]).toBeLessThan(0.15);
          expect(env[n / 2]).toBeLessThan(0.15);
        }

        // The largest value sits strictly between the centre and an edge.
        const maxVal = Math.max(...env);
        const argmax = env.indexOf(maxVal);
        expect(maxVal).toBeGreaterThan(0.9);
        expect(Math.abs(argmax - c)).toBeGreaterThan(0.5);
        expect(argmax).toBeGreaterThan(0);
        expect(argmax).toBeLessThan(n - 1);
      }),
      { numRuns: 100 },
    );
  });
});
