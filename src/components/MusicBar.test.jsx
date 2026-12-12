import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import MusicBar from './MusicBar.jsx';
import { VIEW_HEIGHT, barRect, buildBars } from '../logic/musicBars.js';

let callbacks;
let nextId;
let cancelled;
let clock;

const FRAME_MS = 16;

// Run the pending animation frames, one frame of time later.
function step() {
  clock += FRAME_MS;
  const pending = [...callbacks.entries()];
  callbacks.clear();
  for (const [, cb] of pending) cb(clock);
}
const steps = (n) => {
  for (let i = 0; i < n; i++) step();
};

beforeEach(() => {
  callbacks = new Map();
  nextId = 1;
  cancelled = [];
  clock = 1000;
  vi.stubGlobal('requestAnimationFrame', (cb) => {
    const id = nextId++;
    callbacks.set(id, cb);
    return id;
  });
  vi.stubGlobal('cancelAnimationFrame', (id) => {
    cancelled.push(id);
    callbacks.delete(id);
  });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const BARS = buildBars();
const FIRST = 0; // bass end
const LAST = BARS.length - 1; // treble end
const BIN_COUNT = 1024;
const SAMPLE_RATE = 48000;
const SETTLE = 40; // frames: long enough for a bar to reach a new, louder level

// The bar rects only (not the clip rect in <defs> or the baseline).
const barEls = (container) => [...container.querySelectorAll('.music-bar svg > g rect')];
const num = (el, name) => Number(el.getAttribute(name));
const restY = (i) => barRect(BARS[i], 0).y;
const fullY = (i) => barRect(BARS[i], 1).y;

// A fake player. `spectrum.data` is what the analyser reports (null: not playing).
function makePlayer(data = null) {
  const spectrum = { data };
  return {
    spectrum,
    getSpectrum: () => spectrum.data,
    getSampleRate: () => SAMPLE_RATE,
  };
}
const bassOnly = () => new Uint8Array(BIN_COUNT).fill(255, 0, 20); // up to about 470 Hz
const trebleOnly = () => new Uint8Array(BIN_COUNT).fill(255, 400); // from about 9.4 kHz

describe('MusicBar', () => {
  it('draws one rect per bar and no line under them', () => {
    const { container } = render(<MusicBar player={makePlayer()} />);
    expect(barEls(container)).toHaveLength(BARS.length);
    expect(container.querySelector('.music-bar-baseline')).toBeNull();
    expect(container.querySelectorAll('.music-bar svg > rect')).toHaveLength(0);
  });

  it('raises the left bars for bass and leaves the right bars down', () => {
    const { container } = render(<MusicBar player={makePlayer(bassOnly())} />);
    const els = barEls(container);
    steps(SETTLE);
    expect(num(els[FIRST], 'y')).toBeCloseTo(fullY(FIRST), 3);
    expect(num(els[LAST], 'y')).toBeCloseTo(restY(LAST), 3);
  });

  it('raises the right bars for treble and leaves the left bars down', () => {
    const { container } = render(<MusicBar player={makePlayer(trebleOnly())} />);
    const els = barEls(container);
    steps(SETTLE);
    expect(num(els[LAST], 'y')).toBeCloseTo(fullY(LAST), 3);
    expect(num(els[FIRST], 'y')).toBeCloseTo(restY(FIRST), 3);
  });

  it('follows a change of sound: up quickly, down slowly', () => {
    const player = makePlayer(bassOnly());
    const { container } = render(<MusicBar player={player} />);
    const first = barEls(container)[FIRST];
    step();
    const afterOneFrame = num(first, 'y');
    expect(afterOneFrame).toBeLessThan(restY(FIRST)); // already moving up
    steps(SETTLE);

    player.spectrum.data = new Uint8Array(BIN_COUNT); // silence
    step();
    const falling = num(first, 'y');
    expect(falling).toBeGreaterThan(fullY(FIRST));
    // One frame up covers more distance than one frame down.
    expect(restY(FIRST) - afterOneFrame).toBeGreaterThan(falling - fullY(FIRST));
    steps(300);
    expect(num(first, 'y')).toBeCloseTo(restY(FIRST), 3);
  });

  it('stays at rest while the song is not playing, and falls back when it stops', () => {
    const player = makePlayer(null);
    const { container } = render(<MusicBar player={player} />);
    const els = barEls(container);
    steps(5);
    for (let i = 0; i < els.length; i++) expect(num(els[i], 'y')).toBeCloseTo(restY(i));

    player.spectrum.data = bassOnly();
    steps(SETTLE);
    expect(num(els[FIRST], 'y')).toBeCloseTo(fullY(FIRST), 3);
    player.spectrum.data = null;
    steps(300);
    expect(num(els[FIRST], 'y')).toBeCloseTo(restY(FIRST), 3);
  });

  it('keeps the bottom of every bar on the baseline and never moves the element', () => {
    const player = makePlayer(bassOnly());
    const { container } = render(<MusicBar player={player} />);
    const root = container.querySelector('.music-bar');
    const els = barEls(container);
    const checkBottoms = () => {
      for (const el of els) {
        // The drawn rect hangs half a bar width below the baseline (clipped off).
        const visibleBottom = num(el, 'y') + num(el, 'height') - num(el, 'width') / 2;
        expect(visibleBottom).toBeCloseTo(VIEW_HEIGHT);
      }
    };
    for (let i = 0; i < 10; i++) {
      step();
      checkBottoms();
    }
    player.spectrum.data = trebleOnly();
    for (let i = 0; i < 10; i++) {
      step();
      checkBottoms();
    }
    expect(root.style.transform).toBe('');
  });

  it('cancels the animation loop on unmount', () => {
    const { unmount } = render(<MusicBar player={makePlayer()} />);
    step();
    const pendingId = [...callbacks.keys()][0];
    unmount();
    expect(cancelled).toContain(pendingId);
    expect(callbacks.size).toBe(0);
  });
});
