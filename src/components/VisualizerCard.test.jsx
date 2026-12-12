import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, cleanup, fireEvent, screen, act } from '@testing-library/react';
import VisualizerCard from './VisualizerCard.jsx';

// ---------- Fakes ----------

class FakeGradient {
  constructor(args) {
    this.args = args;
    this.stops = [];
  }
  addColorStop(offset, color) {
    this.stops.push([offset, color]);
  }
}

class FakeCtx {
  constructor() {
    this.calls = [];
    this.fillStyle = '';
    this.strokeStyle = '';
    this.shadowBlur = 0;
    this.shadowColor = '';
    this.globalAlpha = 1;
    this.lineWidth = 1;
    for (const name of [
      'clearRect', 'fillRect', 'beginPath', 'closePath', 'moveTo', 'bezierCurveTo', 'arc',
      'fill', 'stroke', 'save', 'restore', 'translate', 'scale', 'roundRect', 'rect', 'setTransform',
    ]) {
      this[name] = (...args) => {
        this.calls.push({
          name,
          args,
          shadowBlur: this.shadowBlur,
          shadowColor: this.shadowColor,
          fillStyle: this.fillStyle,
          strokeStyle: this.strokeStyle,
        });
      };
    }
  }
  createRadialGradient(...args) {
    this.calls.push({ name: 'createRadialGradient', args });
    return new FakeGradient(args);
  }
  named(name) {
    return this.calls.filter((c) => c.name === name);
  }
}

class FakeAudioContext {
  static instances = [];
  constructor() {
    this.sampleRate = 44100;
    this.currentTime = 0;
    this.destination = { kind: 'destination' };
    this.oscillators = [];
    this.close = vi.fn(() => Promise.resolve());
    this.resume = vi.fn(() => Promise.resolve());
    this.analyser = {
      fftSize: 0,
      frequencyBinCount: 128,
      connect: vi.fn(),
      getByteFrequencyData: vi.fn((arr) => arr.fill(FakeAudioContext.level)),
    };
    FakeAudioContext.instances.push(this);
  }
  createAnalyser() {
    return this.analyser;
  }
  createMediaElementSource(el) {
    return { el, connect: vi.fn() };
  }
  createOscillator() {
    const osc = {
      type: '',
      frequency: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
      connect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
    };
    this.oscillators.push(osc);
    return osc;
  }
  createGain() {
    return {
      gain: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
      connect: vi.fn(),
    };
  }
}
FakeAudioContext.level = 0;

class FakeAudio {
  static instances = [];
  static rejectPlay = false;
  constructor() {
    this.loop = false;
    this.src = '';
    this.play = vi.fn(() =>
      FakeAudio.rejectPlay ? Promise.reject(new Error('NotAllowed')) : Promise.resolve(),
    );
    this.pause = vi.fn();
    this.removeAttribute = vi.fn();
    FakeAudio.instances.push(this);
  }
}

class FakeImage {
  static instances = [];
  constructor() {
    this.onload = null;
    this.onerror = null;
    FakeImage.instances.push(this);
  }
}

class FakeResizeObserver {
  static instances = [];
  constructor(cb) {
    this.cb = cb;
    this.observe = vi.fn();
    this.disconnect = vi.fn();
    FakeResizeObserver.instances.push(this);
  }
}

// ---------- Harness ----------

let ctx;
let rafCallbacks;
let rafId;
let cancelled;
let clock;
let size;
let urlCounter;
let mqls;
let originals;

function step() {
  clock += 16;
  const pending = [...rafCallbacks.entries()];
  rafCallbacks.clear();
  for (const [, cb] of pending) cb(clock);
}

function renderCard(props = {}) {
  const utils = render(<VisualizerCard defaultPhoto="default.jpg" {...props} />);
  return utils;
}

function fileInput(label) {
  return screen.getByLabelText(label);
}

function choose(input, file) {
  fireEvent.change(input, { target: { files: [file] } });
}

beforeEach(() => {
  ctx = new FakeCtx();
  rafCallbacks = new Map();
  rafId = 1;
  cancelled = [];
  clock = 0;
  size = { width: 800, height: 600 };
  urlCounter = 0;
  mqls = [];
  FakeAudioContext.instances = [];
  FakeAudioContext.level = 0;
  FakeAudio.instances = [];
  FakeAudio.rejectPlay = false;
  FakeImage.instances = [];
  FakeResizeObserver.instances = [];

  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => ctx);
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(() => ({
    x: 0, y: 0, top: 0, left: 0, right: size.width, bottom: size.height,
    width: size.width, height: size.height,
  }));

  vi.stubGlobal('requestAnimationFrame', (cb) => {
    const id = rafId++;
    rafCallbacks.set(id, cb);
    return id;
  });
  vi.stubGlobal('cancelAnimationFrame', (id) => {
    cancelled.push(id);
    rafCallbacks.delete(id);
  });
  vi.stubGlobal('AudioContext', FakeAudioContext);
  vi.stubGlobal('Audio', FakeAudio);
  vi.stubGlobal('Image', FakeImage);
  vi.stubGlobal('ResizeObserver', FakeResizeObserver);
  vi.stubGlobal('devicePixelRatio', 2);
  vi.stubGlobal('matchMedia', (query) => {
    const listeners = new Set();
    const mql = {
      query,
      addEventListener: vi.fn((_t, fn) => listeners.add(fn)),
      removeEventListener: vi.fn((_t, fn) => listeners.delete(fn)),
      fire: () => [...listeners].forEach((fn) => fn()),
    };
    mqls.push(mql);
    return mql;
  });

  originals = { create: URL.createObjectURL, revoke: URL.revokeObjectURL };
  URL.createObjectURL = vi.fn(() => `blob:fake-${++urlCounter}`);
  URL.revokeObjectURL = vi.fn();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  URL.createObjectURL = originals.create;
  URL.revokeObjectURL = originals.revoke;
});

// ---------- Tests ----------

describe('VisualizerCard layout (1.1, 1.5, 1.6, 1.7)', () => {
  it('fills the parent, hides overflow, covers the photo and shows the 0.45 vignette', () => {
    renderCard();
    const root = screen.getByTestId('visualizer-card');
    expect(root.style.width).toBe('100%');
    expect(root.style.height).toBe('100%');
    expect(root.style.overflow).toBe('hidden');
    const img = root.querySelector('img');
    expect(img.style.objectFit).toBe('cover');
    expect(screen.getByTestId('vignette').getAttribute('style')).toMatch(/0\.45/);
  });

  it('puts a full-size click-through canvas above the background', () => {
    const { container } = renderCard();
    const canvas = container.querySelector('canvas');
    expect(canvas.style.position).toBe('absolute');
    expect(canvas.style.width).toBe('100%');
    expect(canvas.style.height).toBe('100%');
    expect(canvas.style.pointerEvents).toBe('none');
    const children = [...screen.getByTestId('visualizer-card').children];
    expect(children.indexOf(canvas)).toBeGreaterThan(children.indexOf(container.querySelector('img')));
  });

  it('shows the default photo until one is uploaded', () => {
    const { container } = renderCard();
    expect(container.querySelector('img').getAttribute('src')).toBe('default.jpg');
  });
});

describe('photo upload (2.2, 2.3, 2.4)', () => {
  it('shows an uploaded image once it loads and revokes the previous upload', () => {
    const { container } = renderCard();
    const input = fileInput('Upload photo');
    choose(input, new File(['a'], 'a.png', { type: 'image/png' }));
    expect(URL.createObjectURL).toHaveBeenCalledTimes(1);
    // not shown until loaded
    expect(container.querySelector('img').getAttribute('src')).toBe('default.jpg');
    act(() => FakeImage.instances[0].onload());
    expect(container.querySelector('img').getAttribute('src')).toBe('blob:fake-1');

    choose(input, new File(['b'], 'b.png', { type: 'image/png' }));
    act(() => FakeImage.instances[1].onload());
    expect(container.querySelector('img').getAttribute('src')).toBe('blob:fake-2');
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:fake-1');
  });

  it('ignores non-image files', () => {
    const { container } = renderCard();
    choose(fileInput('Upload photo'), new File(['x'], 'x.txt', { type: 'text/plain' }));
    expect(URL.createObjectURL).not.toHaveBeenCalled();
    expect(container.querySelector('img').getAttribute('src')).toBe('default.jpg');
  });
});

describe('playback (3.2, 3.3, 3.6, 3.10, 3.12)', () => {
  it('starts paused and creates no AudioContext before a user action', () => {
    renderCard();
    expect(screen.getByRole('button', { name: 'Play' })).toBeTruthy();
    expect(FakeAudioContext.instances).toHaveLength(0);
  });

  it('plays the demo beat at 120 BPM through the analyser when no file is chosen', () => {
    vi.useFakeTimers();
    renderCard();
    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    const ac = FakeAudioContext.instances[0];
    expect(FakeAudioContext.instances).toHaveLength(1);
    expect(ac.resume).toHaveBeenCalled();
    expect(ac.analyser.fftSize).toBe(256);
    expect(screen.getByRole('button', { name: 'Pause' })).toBeTruthy();
    expect(ac.oscillators.length).toBeGreaterThan(0);

    ac.currentTime = 2;
    act(() => {
      vi.advanceTimersByTime(25);
    });
    const starts = ac.oscillators.map((o) => o.start.mock.calls[0][0]);
    for (let i = 1; i < starts.length; i++) {
      expect(starts[i] - starts[i - 1]).toBeCloseTo(0.5, 5);
    }

    // pause stops scheduling
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
    const count = ac.oscillators.length;
    ac.currentTime = 10;
    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(ac.oscillators).toHaveLength(count);
    expect(screen.getByRole('button', { name: 'Play' })).toBeTruthy();
  });

  it('starts playing a chosen audio file in a looping element', () => {
    renderCard();
    choose(fileInput('Upload audio'), new File(['s'], 'song.mp3', { type: 'audio/mpeg' }));
    const el = FakeAudio.instances[0];
    expect(el.src).toBe('blob:fake-1');
    expect(el.loop).toBe(true);
    expect(el.play).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Pause' })).toBeTruthy();
    expect(FakeAudioContext.instances).toHaveLength(1);
  });

  it('ignores a chosen file that is not audio', () => {
    renderCard();
    choose(fileInput('Upload audio'), new File(['x'], 'x.png', { type: 'image/png' }));
    expect(URL.createObjectURL).not.toHaveBeenCalled();
    expect(FakeAudioContext.instances).toHaveLength(0);
  });

  it('returns to paused and shows an error when playback is rejected', async () => {
    FakeAudio.rejectPlay = true;
    renderCard();
    await act(async () => {
      choose(fileInput('Upload audio'), new File(['s'], 'song.wav', { type: 'audio/wav' }));
    });
    expect(screen.getByRole('alert').textContent).not.toBe('');
    expect(screen.getByRole('button', { name: 'Play' })).toBeTruthy();
  });
});

describe('drawing (6.3, 6.4, and spectrum/glow/orbs)', () => {
  it('draws hearts with Bezier curves, blur 15 and 0.25 alpha fill in emerald when paused', () => {
    renderCard();
    step();
    const beziers = ctx.named('bezierCurveTo');
    expect(beziers.length).toBeGreaterThan(0);
    expect(beziers.every((c) => c.shadowBlur === 15)).toBe(true);
    expect(beziers.every((c) => c.shadowColor === '#00ff55')).toBe(true);
    expect(beziers.every((c) => c.strokeStyle === '#00ff55')).toBe(true);
    const heartFills = ctx.named('fill').filter((c) => c.shadowBlur === 15);
    expect(heartFills.length).toBeGreaterThanOrEqual(35);
    expect(heartFills[0].fillStyle).toBe('rgba(0,255,85,0.25)');
  });

  it('draws orbs and the bottom glow with radial gradients and white rounded bars', () => {
    renderCard();
    step();
    expect(ctx.named('arc').length).toBe(27);
    expect(ctx.named('createRadialGradient').length).toBe(28); // 27 orbs + glow
    const bars = ctx.named('roundRect');
    expect(bars.length).toBeGreaterThanOrEqual(60);
    expect(bars.length).toBeLessThanOrEqual(80);
    expect(bars[0].fillStyle).toBe('#ffffff');
  });

  it('reads analyser data once per frame while playing and strengthens the glow with bass', () => {
    FakeAudioContext.level = 255;
    renderCard();
    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    const ac = FakeAudioContext.instances[0];
    ac.analyser.getByteFrequencyData.mockClear();
    ctx.calls.length = 0;
    step();
    expect(ac.analyser.getByteFrequencyData).toHaveBeenCalledTimes(1);
    const beziers = ctx.named('bezierCurveTo');
    expect(beziers.every((c) => c.shadowBlur === 30)).toBe(true);
  });
});

describe('theme toggle (9.x)', () => {
  it('switches the draw colour to crimson on the next frame', () => {
    renderCard();
    step();
    fireEvent.click(screen.getByRole('button', { name: 'Theme: Emerald' }));
    expect(screen.getByRole('button', { name: 'Theme: Crimson' })).toBeTruthy();
    ctx.calls.length = 0;
    step();
    const beziers = ctx.named('bezierCurveTo');
    expect(beziers.every((c) => c.shadowColor === '#ff2a6d')).toBe(true);
    const grad = ctx.named('createRadialGradient');
    expect(grad.length).toBeGreaterThan(0);
  });
});

describe('controls (10.4)', () => {
  it('has named buttons and labelled inputs in the corners', () => {
    renderCard();
    expect(screen.getByRole('button', { name: 'Play' })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Theme:/ })).toBeTruthy();
    expect(fileInput('Upload photo').getAttribute('accept')).toBe('image/*');
    expect(fileInput('Upload audio').getAttribute('accept')).toContain('.mp3');
    const left = screen.getByTestId('controls-left');
    const right = screen.getByTestId('controls-right');
    expect(left.style.left).toBe('12px');
    expect(right.style.right).toBe('12px');
    expect(left.querySelector('label').style.backdropFilter).toMatch(/blur/);
  });
});

describe('resizing (11.3, 11.4)', () => {
  it('sizes the buffer by CSS size times pixel ratio and follows size changes', () => {
    const { container } = renderCard();
    const canvas = container.querySelector('canvas');
    expect(canvas.width).toBe(1600);
    expect(canvas.height).toBe(1200);
    expect(ctx.named('setTransform')[0].args).toEqual([2, 0, 0, 2, 0, 0]);

    size = { width: 400, height: 300 };
    act(() => FakeResizeObserver.instances[0].cb());
    expect(canvas.width).toBe(800);
    expect(canvas.height).toBe(600);
  });

  it('resizes when the pixel ratio changes', () => {
    const { container } = renderCard();
    const canvas = container.querySelector('canvas');
    vi.stubGlobal('devicePixelRatio', 3);
    act(() => mqls[0].fire());
    expect(canvas.width).toBe(2400);
    expect(canvas.height).toBe(1800);
    // re-armed for the new ratio
    expect(mqls.length).toBe(2);
    expect(mqls[1].query).toContain('3dppx');
  });
});

describe('unmount cleanup (11.5, 11.6, 11.7)', () => {
  it('cancels the frame, stops audio, closes the context and revokes URLs', () => {
    const { unmount } = renderCard();
    choose(fileInput('Upload photo'), new File(['a'], 'a.png', { type: 'image/png' }));
    act(() => FakeImage.instances[0].onload()); // blob:fake-1
    choose(fileInput('Upload audio'), new File(['s'], 's.mp3', { type: 'audio/mpeg' })); // blob:fake-2
    const pending = [...rafCallbacks.keys()];
    const el = FakeAudio.instances[0];
    const ac = FakeAudioContext.instances[0];
    const ro = FakeResizeObserver.instances[0];

    unmount();

    expect(pending.length).toBeGreaterThan(0);
    expect(pending.every((id) => cancelled.includes(id))).toBe(true);
    expect(el.pause).toHaveBeenCalled();
    expect(el.src).toBe('');
    expect(ac.close).toHaveBeenCalledTimes(1);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:fake-1');
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:fake-2');
    expect(ro.disconnect).toHaveBeenCalled();
    expect(mqls[0].removeEventListener).toHaveBeenCalled();
  });

  it('stops the demo beat timer on unmount', () => {
    vi.useFakeTimers();
    const { unmount } = renderCard();
    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    const ac = FakeAudioContext.instances[0];
    unmount();
    const count = ac.oscillators.length;
    ac.currentTime = 5;
    vi.advanceTimersByTime(500);
    expect(ac.oscillators).toHaveLength(count);
    expect(ac.close).toHaveBeenCalled();
  });
});
