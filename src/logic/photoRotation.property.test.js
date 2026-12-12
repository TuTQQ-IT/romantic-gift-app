import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { initPhotoState, photoReducer } from './photoRotation.js';

const scenarioArb = fc.integer({ min: 0, max: 8 }).chain((count) => {
  const eventArb =
    count === 0
      ? fc.constant({ type: 'TICK', index: 0 })
      : fc.record({
          type: fc.constantFrom('PHOTO_LOADED', 'PHOTO_FAILED', 'TICK'),
          index: fc.integer({ min: 0, max: count - 1 }),
        });
  return fc.record({
    count: fc.constant(count),
    events: fc.array(eventArb, { minLength: 0, maxLength: 40 }),
  });
});

describe('photoRotation properties', () => {
  // Feature: romantic-gift-app, Property 5: Only loaded photos are shown, and a failed photo stays out
  // **Validates: Requirements 4.6, 4.7, 4.8**
  it('Property 5: only loaded photos are shown, and a failed photo stays out', () => {
    fc.assert(
      fc.property(scenarioArb, ({ count, events }) => {
        let state = initPhotoState(count);
        const failed = new Set();
        const check = (s) => {
          if (typeof s.current === 'number') {
            expect(s.statuses[s.current]).toBe('loaded');
          }
          const anyLoaded = s.statuses.includes('loaded');
          expect(s.current === null).toBe(!anyLoaded);
          for (const i of failed) expect(s.statuses[i]).toBe('failed');
          s.statuses.forEach((st, i) => {
            if (st === 'failed') failed.add(i);
          });
        };
        check(state);
        for (const event of events) {
          state = photoReducer(state, event);
          check(state);
        }
      }),
      { numRuns: 200 },
    );
  });
});

describe('photoRotation rotation property', () => {
  // Feature: romantic-gift-app, Property 6: The background visits the loaded photos in order and wraps around
  // **Validates: Requirements 4.3, 4.4, 4.5**
  it('Property 6: the background visits the loaded photos in order and wraps around', () => {
    fc.assert(
      fc.property(
        scenarioArb,
        fc.integer({ min: 0, max: 30 }),
        ({ count, events }, k) => {
          let state = initPhotoState(count);
          for (const event of events) state = photoReducer(state, event);
          const loaded = [];
          state.statuses.forEach((st, i) => {
            if (st === 'loaded') loaded.push(i);
          });
          fc.pre(loaded.length >= 1);
          const start = loaded.indexOf(state.current);
          expect(start).toBeGreaterThanOrEqual(0);
          for (let t = 0; t < k; t++) {
            state = photoReducer(state, { type: 'TICK', index: 0 });
          }
          expect(state.current).toBe(loaded[(start + k) % loaded.length]);
        },
      ),
      { numRuns: 200 },
    );
  });
});
