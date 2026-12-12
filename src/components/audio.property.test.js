import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { bassBinRange, bassLevel } from './VisualizerCard.jsx';

describe('VisualizerCard audio analysis (properties)', () => {
  // Feature: audio-reactive-heart-overlay, Property 2: Bass level is a bounded number that is zero when paused
  // **Validates: Requirements 5.4, 5.5**
  it('Property 2: Bass level is a bounded number that is zero when paused', () => {
    const dataArb = fc.oneof(
      fc.uint8Array({ minLength: 0, maxLength: 256 }),
      fc.uint8Array({ minLength: 128, maxLength: 128 }),
    );
    const rateArb = fc.oneof(
      fc.double({ min: 1, max: 192000, noNaN: true }),
      fc.constantFrom(8000, 22050, 44100, 48000, 0, -1, 1),
    );
    fc.assert(
      fc.property(dataArb, rateArb, fc.boolean(), (data, sampleRate, playing) => {
        const level = bassLevel(data, sampleRate, playing);
        expect(typeof level).toBe('number');
        expect(Number.isFinite(level)).toBe(true);
        expect(level).toBeGreaterThanOrEqual(0);
        expect(level).toBeLessThanOrEqual(1);
        if (!playing || data.length === 0) {
          expect(level).toBe(0);
        }
      }),
      { numRuns: 200 },
    );
  });

  // Feature: audio-reactive-heart-overlay, Property 3: Bass level depends only on the bass bins
  // **Validates: Requirements 5.3, 5.6**
  it('Property 3: Bass level depends only on the bass bins', () => {
    const rateArb = fc.oneof(
      fc.double({ min: 0.001, max: 192000, noNaN: true }),
      fc.constantFrom(1, 10, 100, 8000, 22050, 44100, 48000),
    );
    fc.assert(
      fc.property(
        fc.uint8Array({ minLength: 1, maxLength: 256 }),
        fc.uint8Array({ minLength: 256, maxLength: 256 }),
        rateArb,
        (data, noise, sampleRate) => {
          const { from, to } = bassBinRange(data.length, sampleRate);
          expect(from).toBe(0);
          expect(to).toBeGreaterThanOrEqual(from);
          expect(to).toBeLessThan(data.length);
          const changed = Uint8Array.from(data, (v, i) => (i >= from && i <= to ? v : noise[i]));
          expect(bassLevel(changed, sampleRate, true)).toBe(bassLevel(data, sampleRate, true));
        },
      ),
      { numRuns: 200 },
    );
  });});
