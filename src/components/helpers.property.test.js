import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { classifyFile, toggleTheme, bufferSize, clampDt, MAX_DT, isVisualizerRoute } from './VisualizerCard.jsx';

describe('VisualizerCard helpers (properties)', () => {
  // Feature: audio-reactive-heart-overlay, Property 1: File classification follows the file type
  // **Validates: Requirements 2.4, 3.9**
  it('Property 1: File classification follows the file type', () => {
    const typeArb = fc.oneof(
      fc.string(),
      fc.string().map((s) => `image/${s}`),
      fc.string().map((s) => `audio/${s}`),
      fc.constant(''),
    );
    const nameArb = fc.oneof(
      fc.string(),
      fc.tuple(fc.string(), fc.constantFrom('.mp3', '.wav', '.MP3', '.Wav', '.WAV', '.png', '.txt')).map(([a, b]) => a + b),
    );
    fc.assert(
      fc.property(typeArb, nameArb, (type, name) => {
        const isImage = type.startsWith('image/');
        const lower = name.toLowerCase();
        const isAudio =
          !isImage &&
          (type.startsWith('audio/') || (type === '' && (lower.endsWith('.mp3') || lower.endsWith('.wav'))));
        const expected = isImage ? 'image' : isAudio ? 'audio' : 'other';
        expect(classifyFile({ type, name })).toBe(expected);
      }),
      { numRuns: 200 },
    );
  });

  // Feature: audio-reactive-heart-overlay, Property 11: Toggling the theme twice restores it
  // **Validates: Requirements 9.3**
  it('Property 11: Toggling the theme twice restores it', () => {
    fc.assert(
      fc.property(fc.constantFrom('emerald', 'crimson'), (name) => {
        const other = name === 'emerald' ? 'crimson' : 'emerald';
        expect(toggleTheme(name)).toBe(other);
        expect(toggleTheme(toggleTheme(name))).toBe(name);
      }),
      { numRuns: 100 },
    );
  });

  // Feature: audio-reactive-heart-overlay, Property 12: The drawing buffer is the CSS size times the pixel ratio
  // **Validates: Requirements 11.2**
  it('Property 12: The drawing buffer is the CSS size times the pixel ratio', () => {
    fc.assert(
      fc.property(
        fc.double({ min: 1, max: 10000, noNaN: true }),
        fc.double({ min: 0.5, max: 4, noNaN: true }),
        (cssSize, pixelRatio) => {
          const result = bufferSize(cssSize, pixelRatio);
          const product = cssSize * pixelRatio;
          expect(Number.isInteger(result)).toBe(true);
          expect(result).toBeGreaterThanOrEqual(1);
          if (product >= 1) {
            expect(Math.abs(result - product)).toBeLessThanOrEqual(0.5);
          }
        },
      ),
      { numRuns: 200 },
    );
  });
});

describe('clampDt (properties)', () => {
  // Feature: audio-reactive-heart-overlay, Property 13: The animation time step is bounded
  // **Validates: Requirements 11.10**
  it('Property 13: The animation time step is bounded', () => {
    const inputArb = fc.oneof(
      fc.double({ noNaN: false }),
      fc.double({ min: 0, max: MAX_DT, noNaN: true }),
      fc.double({ min: -1e6, max: 1e6, noNaN: true }),
      fc.constantFrom(NaN, Infinity, -Infinity, 0, -0, MAX_DT),
    );
    fc.assert(
      fc.property(inputArb, (x) => {
        const out = clampDt(x);
        expect(typeof out).toBe('number');
        expect(Number.isNaN(out)).toBe(false);
        expect(out).toBeGreaterThanOrEqual(0);
        expect(out).toBeLessThanOrEqual(MAX_DT);
        if (x >= 0 && x <= MAX_DT) expect(out === x).toBe(true);
      }),
      { numRuns: 200 },
    );
  });
});

describe('isVisualizerRoute (properties)', () => {
  // Feature: audio-reactive-heart-overlay, Property 14: Only the visualizer query selects the card
  // **Validates: Requirements 12.2, 12.3**
  it('Property 14: Only the visualizer query selects the card', () => {
    const keyArb = fc.oneof(
      fc.constantFrom('visualizer', 'Visualizer', 'visualizers', 'a', 'x', ''),
      fc.string({ maxLength: 8 }),
    );
    const pairsArb = fc.array(fc.tuple(keyArb, fc.string({ maxLength: 8 })), { maxLength: 6 });
    fc.assert(
      fc.property(pairsArb, fc.boolean(), (pairs, withQuestion) => {
        const qs = new URLSearchParams(pairs).toString();
        const search = (withQuestion ? '?' : '') + qs;
        const expected = pairs.some(([k]) => k === 'visualizer');
        expect(isVisualizerRoute(search)).toBe(expected);
      }),
      { numRuns: 200 },
    );
    // Raw arbitrary strings agree with URLSearchParams parsing
    fc.assert(
      fc.property(fc.string(), (search) => {
        expect(isVisualizerRoute(search)).toBe(new URLSearchParams(search).has('visualizer'));
      }),
      { numRuns: 200 },
    );
    // Queries without the key never select the card
    expect(isVisualizerRoute('')).toBe(false);
    expect(isVisualizerRoute('?a=1&b=2')).toBe(false);
    expect(isVisualizerRoute('?visualizer')).toBe(true);
    expect(isVisualizerRoute('?visualizer=1')).toBe(true);
  });
});
