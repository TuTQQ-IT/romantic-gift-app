import { ANALYSER_FFT_SIZE } from '../config.js';

const SPECTRUM_MIN_DB = -90; // quieter than this reads as 0
const SPECTRUM_MAX_DB = -10; // louder than this reads as 255
const SPECTRUM_SMOOTHING = 0.4; // light smoothing; the bars do their own attack and release

export function createSongPlayer(songUrl, { onPlaying, onFailed } = {}) {
  const fail = () => {
    if (onFailed) onFailed();
  };

  let playing = false;
  let errored = false;
  let ctx = null;
  let analyser = null;
  let spectrum = null; // one frame of frequency data, reused on every read

  const audio = new Audio();
  audio.preload = 'auto';
  audio.loop = true;

  audio.addEventListener('playing', () => {
    playing = true;
    if (onPlaying) onPlaying();
  });
  audio.addEventListener('error', () => {
    errored = true;
    playing = false;
    fail();
  });

  if (songUrl == null) {
    errored = true;
    fail();
  } else {
    audio.src = songUrl;
  }

  function setupAnalyser() {
    if (ctx) return;
    try {
      const Ctor = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!Ctor) return;
      const c = new Ctor();
      const resumed = c.resume && c.resume();
      if (resumed && typeof resumed.catch === 'function') resumed.catch(() => {});
      const source = c.createMediaElementSource(audio);
      const node = c.createAnalyser();
      node.fftSize = ANALYSER_FFT_SIZE;
      // A wider, higher dB window than the default keeps loud bass from sitting
      // at the maximum all the time. maxDecibels is set first so min < max holds.
      node.maxDecibels = SPECTRUM_MAX_DB;
      node.minDecibels = SPECTRUM_MIN_DB;
      node.smoothingTimeConstant = SPECTRUM_SMOOTHING;
      source.connect(node);
      node.connect(c.destination);
      ctx = c;
      analyser = node;
      spectrum = new Uint8Array(node.frequencyBinCount);
    } catch {
      analyser = null;
      spectrum = null;
    }
  }

  function isPlaying() {
    return playing && !audio.paused && !errored;
  }

  return {
    start() {
      if (songUrl == null) return;
      setupAnalyser();
      try {
        const p = audio.play();
        if (p && typeof p.catch === 'function') p.catch(fail);
      } catch {
        fail();
      }
    },
    stop() {
      audio.pause();
      playing = false;
    },
    isPlaying,
    // One frame of frequency data: a byte per bin, bin i covers
    // i * getSampleRate() / 2 / length Hz. The same array is reused on every
    // call. null while the Song is not playing or cannot be analysed.
    getSpectrum() {
      if (!isPlaying() || !analyser || !spectrum) return null;
      analyser.getByteFrequencyData(spectrum);
      return spectrum;
    },
    getSampleRate() {
      return ctx && ctx.sampleRate > 0 ? ctx.sampleRate : 0;
    },
    dispose() {
      audio.pause();
      audio.removeAttribute('src');
      try {
        audio.load();
      } catch {
        /* ignore */
      }
      playing = false;
      if (ctx) {
        try {
          const r = ctx.close();
          if (r && typeof r.catch === 'function') r.catch(() => {});
        } catch {
          /* ignore */
        }
      }
      ctx = null;
      analyser = null;
      spectrum = null;
    },
  };
}
