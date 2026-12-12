import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { orderPhotos, pickSong, compareFileNames } from './selectMedia.js';

// Feature: romantic-gift-app, Property 11: Every supplied file is used, with no dependence on listing order
// **Validates: Requirements 6.1, 6.2**

// Unique names, each mapped to its own unique URL, plus a random shuffle of the same entries.
const entriesWithShuffle = fc
  .uniqueArray(fc.string({ minLength: 1, maxLength: 12 }), { minLength: 0, maxLength: 20 })
  .chain((names) => {
    const entries = names.map((name, i) => [name, `/assets/file-${i}.bin`]);
    return fc
      .shuffledSubarray(entries, { minLength: entries.length, maxLength: entries.length })
      .map((shuffled) => ({ entries, shuffled }));
  });

const toObject = (entries) => Object.fromEntries(entries);

describe('Property 11: every supplied file is used, with no dependence on listing order', () => {
  it('orderPhotos returns every URL exactly once, in the same order for any listing order', () => {
    fc.assert(
      fc.property(entriesWithShuffle, ({ entries, shuffled }) => {
        const result = orderPhotos(toObject(entries));
        const resultShuffled = orderPhotos(toObject(shuffled));

        expect(result).toHaveLength(entries.length);
        expect(new Set(result).size).toBe(result.length);
        expect([...result].sort()).toEqual(entries.map(([, url]) => url).sort());
        expect(resultShuffled).toEqual(result);
      }),
      { numRuns: 100 }
    );
  });

  it('pickSong returns the URL of the first-sorted name, also under shuffle', () => {
    fc.assert(
      fc.property(entriesWithShuffle, ({ entries, shuffled }) => {
        if (entries.length === 0) {
          expect(pickSong({})).toBeNull();
          return;
        }
        const first = [...entries].sort(([a], [b]) => compareFileNames(a, b))[0][1];

        expect(pickSong(toObject(entries))).toBe(first);
        expect(pickSong(toObject(shuffled))).toBe(first);
      }),
      { numRuns: 100 }
    );
  });
});
