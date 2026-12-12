import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import {
  ATTACK_MS,
  MAX_HZ,
  MAX_STEP_MS,
  MIN_HZ,
  NOISE_FLOOR,
  RELEASE_MS,
  bandEdges,
  bandLevel,
  bandLevels,
  createBandSmoother,
} from './spectrumBands.js';

const SAMPLE_RATES = [8000, 22050, 44100, 48000, 96000];

describe('bandEdges', () => {
  it('splits a normal song into 61 touching bands from 40 Hz to 16 kHz', () => {
    const binCount = 1024;
    const sampleRate = 44100;
    const binHz = sampleRate / 2 / binCount;
    const edges = bandEdges(61, binCount, sampleRate);
    expect(edges).toHaveLength(61);
    expect(edges[0].from).toBe(Math.round(MIN_HZ / binHz));
    expect(edges[60].to).toBe(Math.round(MAX_HZ / binHz));
    for (let i = 1; i < edges.length; i++) expect(edges[i].from).toBe(edges[i - 1].to);
    // Pitch spacing: the treble bands cover many more bins than the bass bands.
    const width = (e) => e.to - e.from;
    expect(width(edges[0])).toBe(1);
    expect(width(edges[60])).toBeGreaterThan(20 * width(edges[0]));
  });

  it('always returns valid, ordered bands; they touch while there are enough bins', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 96 }),
        fc.integer({ min: 1, max: 4096 }),
        fc.constantFrom(...SAMPLE_RATES),
        (count, binCount, sampleRate) => {
          const edges = bandEdges(count, binCount, sampleRate);
          expect(edges).toHaveLength(count);
          for (let i = 0; i < count; i++) {
            const { from, to } = edges[i];
            expect(Number.isInteger(from) && Number.isInteger(to)).toBe(true);
            expect(from).toBeGreaterThanOrEqual(0);
            expect(to).toBeGreaterThan(from);
            expect(to).toBeLessThanOrEqual(binCount);
            if (i > 0) {
              expect(from).toBeGreaterThanOrEqual(edges[i - 1].from);
              expect(to).toBeGreaterThanOrEqual(edges[i - 1].to);
            }
          }
          const binHz = sampleRate / 2 / binCount;
          const lastBin = Math.max(1, Math.min(binCount, Math.round(MAX_HZ / binHz)));
          if (lastBin - edges[0].from >= count) {
            for (let i = 1; i < count; i++) expect(edges[i].from).toBe(edges[i - 1].to);
            expect(edges[count - 1].to).toBe(lastBin);
          }
        },
      ),
      { numRuns: 300 },
    );
  });

  it('returns no bands for invalid input', () => {
    expect(bandEdges(0, 1024, 44100)).toEqual([]);
    expect(bandEdges(61, 0, 44100)).toEqual([]);
    expect(bandEdges(61, 1024, 0)).toEqual([]);
    expect(bandEdges(61, 1024, NaN)).toEqual([]);
  });
});

describe('bandLevel', () => {
  it('is 0 for silence and for anything at or under the noise floor', () => {
    expect(bandLevel(0, 0)).toBe(0);
    expect(bandLevel(255 * NOISE_FLOOR - 1, 0.5)).toBe(0);
    expect(bandLevel(255 * NOISE_FLOOR, 0.5)).toBeCloseTo(0, 10);
    expect(bandLevel(NaN, 0.5)).toBe(0);
  });

  it('is 1 for a full band', () => {
    expect(bandLevel(255, 0)).toBeCloseTo(1);
    expect(bandLevel(255, 1)).toBeCloseTo(1);
  });

  it('lifts the treble end: the same sound reads higher on the right', () => {
    expect(bandLevel(140, 1)).toBeGreaterThan(bandLevel(140, 0));
  });

  it('stays in 0..1 and never falls when the sound or the position rises', () => {
    const byte = fc.double({ min: 0, max: 255, noNaN: true });
    const pos = fc.double({ min: 0, max: 1, noNaN: true });
    fc.assert(
      fc.property(byte, byte, pos, pos, (a, b, p, q) => {
        const lowByte = Math.min(a, b);
        const highByte = Math.max(a, b);
        const lowPos = Math.min(p, q);
        const highPos = Math.max(p, q);
        const level = bandLevel(lowByte, lowPos);
        expect(level).toBeGreaterThanOrEqual(0);
        expect(level).toBeLessThanOrEqual(1);
        expect(bandLevel(highByte, lowPos)).toBeGreaterThanOrEqual(level);
        expect(bandLevel(lowByte, highPos)).toBeGreaterThanOrEqual(level);
      }),
      { numRuns: 300 },
    );
  });
});

describe('bandLevels', () => {
  const edges = bandEdges(61, 1024, 48000);

  it('shows bass on the left and treble on the right', () => {
    const bass = new Uint8Array(1024);
    bass.fill(255, 0, 20); // up to about 470 Hz
    const fromBass = bandLevels(bass, edges);
    expect(fromBass[0]).toBeCloseTo(1);
    expect(fromBass[60]).toBe(0);

    const treble = new Uint8Array(1024);
    treble.fill(255, 400); // from about 9.4 kHz
    const fromTreble = bandLevels(treble, edges);
    expect(fromTreble[0]).toBe(0);
    expect(fromTreble[60]).toBeCloseTo(1);
  });

  it('fills and returns the array it is given', () => {
    const out = new Array(61).fill(9);
    expect(bandLevels(new Uint8Array(1024), edges, out)).toBe(out);
    expect(out.every((v) => v === 0)).toBe(true);
  });

  it('treats missing data as silence', () => {
    expect(bandLevels(null, edges).every((v) => v === 0)).toBe(true);
    expect(bandLevels(new Uint8Array(4).fill(255), edges).slice(10).every((v) => v === 0)).toBe(true);
  });

  it('never lowers a band when the spectrum gets louder', () => {
    const bytes = fc.uint8Array({ minLength: 1024, maxLength: 1024 });
    fc.assert(
      fc.property(bytes, bytes, (a, b) => {
        const louder = a.map((v, i) => Math.max(v, b[i]));
        const quiet = bandLevels(a, edges);
        const loud = bandLevels(louder, edges);
        for (let i = 0; i < edges.length; i++) {
          expect(quiet[i]).toBeGreaterThanOrEqual(0);
          expect(loud[i]).toBeLessThanOrEqual(1);
          expect(loud[i]).toBeGreaterThanOrEqual(quiet[i]);
        }
      }),
      { numRuns: 100 },
    );
  });
});

describe('createBandSmoother', () => {
  it('rises fast and falls slowly', () => {
    expect(ATTACK_MS).toBeLessThan(RELEASE_MS);
    const s = createBandSmoother(1);
    const risen = s.update([1], 16)[0];
    expect(risen).toBeGreaterThan(0.4);
    const fallen = s.update([0], 16)[0];
    expect(fallen).toBeGreaterThan(risen * 0.9);
    expect(fallen).toBeLessThan(risen);
  });

  it('moves the same in real time whatever the frame rate', () => {
    const at60 = createBandSmoother(1);
    const at120 = createBandSmoother(1);
    const once = at60.update([1], 16)[0];
    at120.update([1], 8);
    expect(at120.update([1], 8)[0]).toBeCloseTo(once, 10);
  });

  it('falls back to 0 when there is no sound', () => {
    const s = createBandSmoother(2);
    s.update([1, 0.5], 50);
    let values;
    for (let i = 0; i < 200; i++) values = s.update(null, 16);
    expect(values[0]).toBeCloseTo(0, 4);
    expect(values[1]).toBeCloseTo(0, 4);
  });

  it('ignores a zero, negative or invalid time step and limits a huge one', () => {
    const s = createBandSmoother(1);
    const start = s.update([1], 16)[0];
    expect(s.update([0], 0)[0]).toBe(start);
    expect(s.update([0], -50)[0]).toBe(start);
    expect(s.update([0], NaN)[0]).toBe(start);

    const a = createBandSmoother(1);
    const b = createBandSmoother(1);
    a.update([1], 16);
    b.update([1], 16);
    expect(a.update([0], 1e9)[0]).toBeCloseTo(b.update([0], MAX_STEP_MS)[0], 10);
  });

  it('keeps every level between 0 and 1 for any input', () => {
    const frame = fc.array(fc.double(), { minLength: 3, maxLength: 3 });
    fc.assert(
      fc.property(fc.array(fc.tuple(frame, fc.double()), { maxLength: 30 }), (steps) => {
        const s = createBandSmoother(3);
        for (const [targets, dt] of steps) {
          for (const v of s.update(targets, dt)) {
            expect(v).toBeGreaterThanOrEqual(0);
            expect(v).toBeLessThanOrEqual(1);
          }
        }
      }),
      { numRuns: 200 },
    );
  });
});
