import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import {
  makeHeart,
  makeOrb,
  HEART_COUNT,
  ORB_COUNT,
  stepParticle,
} from './VisualizerCard.jsx';

// Deterministic rand() in [0, 1) that cycles through a generated sequence.
function seqRand(values) {
  let i = 0;
  return () => values[i++ % values.length];
}

const unit = fc.double({ min: 0, max: 1, noNaN: true }).filter((v) => v < 1);
const randSeq = fc.array(unit, { minLength: 1, maxLength: 40 });
const dim = fc.integer({ min: 1, max: 4000 });

describe('particles', () => {
  // Feature: audio-reactive-heart-overlay, Property 4: Generated particles stay within their ranges
  it('Property 4: Generated particles stay within their ranges', () => {
    // **Validates: Requirements 6.1, 6.5, 7.1, 7.2**
    fc.assert(
      fc.property(dim, dim, randSeq, fc.boolean(), (w, h, values, below) => {
        const rand = seqRand(values);
        const heart = makeHeart(w, h, rand, below);
        const orb = makeOrb(w, h, rand, below);
        expect(heart.size).toBeGreaterThanOrEqual(8);
        expect(heart.size).toBeLessThanOrEqual(26);
        expect(orb.radius).toBeGreaterThanOrEqual(4);
        expect(orb.radius).toBeLessThanOrEqual(35);
        expect(HEART_COUNT).toBeGreaterThanOrEqual(35);
        expect(HEART_COUNT).toBeLessThanOrEqual(50);
        expect(ORB_COUNT).toBeGreaterThanOrEqual(25);
        expect(ORB_COUNT).toBeLessThanOrEqual(30);
      }),
      { numRuns: 100 },
    );
  });

  // Feature: audio-reactive-heart-overlay, Property 5: Stepping moves particles up and respawns them below
  it('Property 5: Stepping moves particles up and respawns them below', () => {
    // **Validates: Requirements 6.6, 6.7, 7.3, 7.4**
    const dt = fc.double({ min: 0.001, max: 1, noNaN: true });
    fc.assert(
      fc.property(
        dim, dim, randSeq, fc.boolean(), dt, fc.double({ min: -200, max: 4000, noNaN: true }),
        (w, h, values, isHeart, step, y) => {
          const rand = seqRand(values);
          const base = isHeart ? makeHeart(w, h, rand, false) : makeOrb(w, h, rand, false);
          const p = { ...base, y };
          const extent = isHeart ? p.size : p.radius;
          const next = stepParticle(p, step, w, h, seqRand(values));
          if (y + extent < 0) {
            expect(next.y).toBeGreaterThan(h);
            if (isHeart) {
              expect(next.size).toBeGreaterThanOrEqual(8);
              expect(next.size).toBeLessThanOrEqual(26);
            } else {
              expect(next.radius).toBeGreaterThanOrEqual(4);
              expect(next.radius).toBeLessThanOrEqual(35);
            }
          } else {
            expect(next.y).toBeCloseTo(y - p.speed * step, 6);
            expect(next.y).toBeLessThan(y);
          }
        },
      ),
      { numRuns: 100 },
    );
  });
});