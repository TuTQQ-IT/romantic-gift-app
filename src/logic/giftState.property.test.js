import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { initialGiftState, giftReducer, giftView } from './giftState.js';

describe('giftState properties', () => {
  // Feature: romantic-gift-app, Property 1: The gift stays closed and silent until the tap
  // **Validates: Requirements 2.1, 2.2**
  it('Property 1: stays closed and silent until the tap', () => {
    const eventArb = fc
      .constantFrom('SONG_PLAYING', 'SONG_FAILED', 'START_TIMEOUT')
      .map((type) => ({ type }));

    fc.assert(
      fc.property(fc.array(eventArb, { minLength: 0, maxLength: 30 }), (events) => {
        let state = initialGiftState;
        const check = (s) => {
          expect(s.screen).toBe('start');
          expect(['idle', 'failed']).toContain(s.song);
          expect(giftView(s).showOpeningSign).toBe(false);
        };
        check(state);
        for (const event of events) {
          state = giftReducer(state, event);
          check(state);
        }
      }),
      { numRuns: 100 },
    );
  });
});

describe('giftState screen/song consistency', () => {
  // Feature: romantic-gift-app, Property 2: The screen always matches the state of the Song
  // **Validates: Requirements 2.3, 2.5, 2.6, 2.7, 3.1, 3.3**
  it('Property 2: the screen always matches the state of the Song', () => {
    const eventArb = fc
      .constantFrom('ACTIVATE', 'SONG_PLAYING', 'SONG_FAILED', 'START_TIMEOUT')
      .map((type) => ({ type }));

    fc.assert(
      fc.property(fc.array(eventArb, { minLength: 0, maxLength: 30 }), (events) => {
        let state = initialGiftState;
        const check = (s) => {
          const v = giftView(s);
          const expectGift = s.activated && (s.song === 'playing' || s.song === 'failed');
          expect(v.showGiftScreen).toBe(expectGift);
          expect(v.showStartScreen).toBe(!expectGift);
          expect(v.showOpeningSign).toBe(s.activated && s.song === 'starting');
          expect(v.showSongError).toBe(v.showGiftScreen && s.song === 'failed');
        };
        check(state);
        for (const event of events) {
          state = giftReducer(state, event);
          check(state);
        }
      }),
      { numRuns: 100 },
    );
  });
});

describe('giftState transitions', () => {
  // Feature: romantic-gift-app, Property 3: Each event moves the gift state as the transition table says
  // **Validates: Requirements 2.3, 2.4, 2.7, 2.8**
  it('Property 3: each event moves the gift state as the transition table says', () => {
    const types = ['ACTIVATE', 'SONG_PLAYING', 'SONG_FAILED', 'START_TIMEOUT'];
    const eventArb = fc.constantFrom(...types).map((type) => ({ type }));

    // Independently written table, keyed by "<activated>/<song>" then event type.
    const table = {
      'false/idle': {
        ACTIVATE: { screen: 'start', activated: true, song: 'starting' },
        SONG_FAILED: { screen: 'start', activated: false, song: 'failed' },
      },
      'false/failed': {
        ACTIVATE: { screen: 'gift', activated: true, song: 'failed' },
      },
      'true/starting': {
        SONG_PLAYING: { screen: 'gift', activated: true, song: 'playing' },
        SONG_FAILED: { screen: 'gift', activated: true, song: 'failed' },
        START_TIMEOUT: { screen: 'gift', activated: true, song: 'failed' },
      },
      'true/playing': {
        SONG_FAILED: { screen: 'gift', activated: true, song: 'failed' },
      },
    };

    fc.assert(
      fc.property(fc.array(eventArb, { maxLength: 30 }), eventArb, (events, event) => {
        let state = initialGiftState;
        for (const e of events) state = giftReducer(state, e);

        const before = { ...state };
        const expected = (table[`${state.activated}/${state.song}`] || {})[event.type] || before;
        expect(giftReducer(state, event)).toEqual(expected);
      }),
      { numRuns: 200 },
    );
  });
});

describe('giftState finality', () => {
  // Feature: romantic-gift-app, Property 4: A failed Song and an open gift are final
  // **Validates: Requirements 2.8, 3.4**
  it('Property 4: a failed Song and an open gift are final', () => {
    const eventArb = fc
      .constantFrom('ACTIVATE', 'SONG_PLAYING', 'SONG_FAILED', 'START_TIMEOUT')
      .map((type) => ({ type }));
    const listArb = fc.array(eventArb, { minLength: 0, maxLength: 30 });

    fc.assert(
      fc.property(listArb, listArb, (first, second) => {
        let state = initialGiftState;
        for (const e of first) state = giftReducer(state, e);

        for (const e of second) {
          const before = state;
          state = giftReducer(state, e);
          if (before.song === 'failed') expect(state.song).toBe('failed');
          if (before.screen === 'gift') expect(state.screen).toBe('gift');
        }
      }),
      { numRuns: 200 },
    );
  });
});
