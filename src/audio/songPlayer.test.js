import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createSongPlayer } from './songPlayer.js';

let audios;

class FakeAudio {
  constructor() {
    this.paused = true;
    this.loop = false;
    this.listeners = {};
    this.play = vi.fn(() => Promise.resolve());
    this.pause = vi.fn();
    this.load = vi.fn();
    this.removeAttribute = vi.fn();
    audios.push(this);
  }
  addEventListener(name, fn) {
    this.listeners[name] = fn;
  }
}

describe('songPlayer', () => {
  beforeEach(() => {
    audios = [];
    vi.stubGlobal('Audio', FakeAudio);
    vi.stubGlobal(
      'AudioContext',
      class {
        constructor() {
          throw new Error('no audio context');
        }
      },
    );
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('does not play on creation and loops', () => {
    createSongPlayer('song.mp3');
    expect(audios[0].play).not.toHaveBeenCalled();
    expect(audios[0].loop).toBe(true);
  });

  it('start() calls play()', () => {
    const p = createSongPlayer('song.mp3');
    p.start();
    expect(audios[0].play).toHaveBeenCalledTimes(1);
  });

  it('rejected play() calls onFailed', async () => {
    const onFailed = vi.fn();
    const p = createSongPlayer('song.mp3', { onFailed });
    audios[0].play = vi.fn(() => Promise.reject(new Error('blocked')));
    p.start();
    await Promise.resolve();
    await Promise.resolve();
    expect(onFailed).toHaveBeenCalled();
  });

  it('null URL calls onFailed', () => {
    const onFailed = vi.fn();
    createSongPlayer(null, { onFailed });
    expect(onFailed).toHaveBeenCalled();
  });

  it('throwing AudioContext still plays the Song, with no spectrum', () => {
    const p = createSongPlayer('song.mp3');
    p.start();
    expect(audios[0].play).toHaveBeenCalled();
    audios[0].paused = false;
    audios[0].listeners.playing();
    expect(p.getSpectrum()).toBeNull();
    expect(p.getSampleRate()).toBe(0);
  });
});

describe('songPlayer spectrum', () => {
  let analysers;

  class FakeAnalyser {
    constructor() {
      this.fftSize = 32;
      this.connect = vi.fn();
      // Bin i reads i, so a test can tell the data was really copied.
      this.getByteFrequencyData = vi.fn((out) => out.forEach((_, i) => (out[i] = i % 256)));
      analysers.push(this);
    }
    get frequencyBinCount() {
      return this.fftSize / 2;
    }
  }

  class FakeAudioContext {
    constructor() {
      this.sampleRate = 48000;
      this.destination = {};
      this.resume = vi.fn(() => Promise.resolve());
      this.close = vi.fn(() => Promise.resolve());
    }
    createMediaElementSource() {
      return { connect: vi.fn() };
    }
    createAnalyser() {
      return new FakeAnalyser();
    }
  }

  function startPlaying() {
    const p = createSongPlayer('song.mp3');
    p.start();
    audios[0].paused = false;
    audios[0].listeners.playing();
    return p;
  }

  beforeEach(() => {
    audios = [];
    analysers = [];
    vi.stubGlobal('Audio', FakeAudio);
    vi.stubGlobal('AudioContext', FakeAudioContext);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('gives no spectrum before the Song plays', () => {
    const p = createSongPlayer('song.mp3');
    expect(p.getSpectrum()).toBeNull();
    p.start();
    expect(p.getSpectrum()).toBeNull(); // started, but not playing yet
  });

  it('gives one byte per frequency bin while the Song plays', () => {
    const p = startPlaying();
    const data = p.getSpectrum();
    expect(data).toBeInstanceOf(Uint8Array);
    expect(data).toHaveLength(analysers[0].frequencyBinCount);
    expect(data[5]).toBe(5);
    expect(analysers[0].getByteFrequencyData).toHaveBeenCalledTimes(1);
    expect(p.getSpectrum()).toBe(data); // the same array is reused
    expect(p.getSampleRate()).toBe(48000);
  });

  it('sets a valid decibel window on the analyser', () => {
    startPlaying();
    const node = analysers[0];
    expect(node.minDecibels).toBeLessThan(node.maxDecibels);
    expect(node.maxDecibels).toBeLessThanOrEqual(0);
    expect(node.smoothingTimeConstant).toBeGreaterThanOrEqual(0);
    expect(node.smoothingTimeConstant).toBeLessThan(1);
  });

  it('gives no spectrum after stop() or dispose()', () => {
    const p = startPlaying();
    expect(p.getSpectrum()).not.toBeNull();
    p.stop();
    expect(p.getSpectrum()).toBeNull();

    const q = startPlaying();
    q.dispose();
    expect(q.getSpectrum()).toBeNull();
    expect(q.getSampleRate()).toBe(0);
  });
});
