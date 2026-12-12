// Audio-reactive heart overlay card.
// Pure helpers are named exports; the component is the default export.
import { useEffect, useRef, useState } from 'react';
import { photoUrls } from '../media/giftMedia.js';

export const THEMES = {
  emerald: { name: 'emerald', hex: '#00ff55', rgb: [0, 255, 85] },
  crimson: { name: 'crimson', hex: '#ff2a6d', rgb: [255, 42, 109] },
};
export const FFT_SIZE = 256;
export const BASS_MAX_HZ = 150;
export const HEART_COUNT = 42; // 35..50
export const ORB_COUNT = 27; // 25..30
export const BAR_COUNT = 70; // 60..80
export const HEART_SIZE = [8, 26];
export const ORB_RADIUS = [4, 35];
export const MAX_HEART_SCALE = 1.5;
export const MAX_DT = 0.05; // seconds
export const BAR_MIN_HEIGHT_FRACTION = 0.01;
export const BAR_MAX_HEIGHT_FRACTION = 0.3;
export const DEMO_BPM = 120;

/** Classify a file as 'image', 'audio' or 'other'. */
export function classifyFile({ type, name } = {}) {
  const t = typeof type === 'string' ? type : '';
  const n = typeof name === 'string' ? name.toLowerCase() : '';
  if (t.startsWith('image/')) return 'image';
  if (t.startsWith('audio/')) return 'audio';
  if (t === '' && (n.endsWith('.mp3') || n.endsWith('.wav'))) return 'audio';
  return 'other';
}

/** Switch between the two theme names. */
export function toggleTheme(name) {
  return name === 'emerald' ? 'crimson' : 'emerald';
}

/** True iff the query string has the key "visualizer". */
export function isVisualizerRoute(search) {
  return new URLSearchParams(typeof search === 'string' ? search : '').has('visualizer');
}

/** Drawing buffer size in device pixels, at least 1. */
export function bufferSize(cssSize, pixelRatio) {
  return Math.max(1, Math.round(cssSize * pixelRatio));
}

/** Limit an elapsed time step to [0, MAX_DT]. NaN becomes 0. */
export function clampDt(seconds) {
  if (Number.isNaN(seconds)) return 0;
  return Math.min(MAX_DT, Math.max(0, seconds));
}

/**
 * Inclusive bin range covering 0..BASS_MAX_HZ. Bin i covers i * sampleRate / FFT_SIZE Hz.
 * Always holds at least one bin: { from: 0, to: 0 } at minimum.
 */
export function bassBinRange(binCount, sampleRate) {
  const lastBin = Math.max(0, Math.floor(Number.isFinite(binCount) ? binCount : 0) - 1);
  if (!(sampleRate > 0) || !Number.isFinite(sampleRate)) return { from: 0, to: 0 };
  const highest = Math.floor((BASS_MAX_HZ * FFT_SIZE) / sampleRate);
  return { from: 0, to: Math.max(0, Math.min(lastBin, highest)) };
}

/** Mean of the bass bins divided by 255, in [0, 1]. 0 when not playing or no data. */
export function bassLevel(data, sampleRate, playing) {
  if (!playing || !data || data.length === 0) return 0;
  const { from, to } = bassBinRange(data.length, sampleRate);
  let sum = 0;
  for (let i = from; i <= to; i++) sum += data[i];
  const level = sum / (to - from + 1) / 255;
  if (Number.isNaN(level)) return 0;
  return Math.min(1, Math.max(0, level));
}

/**
 * Bar envelope in [0, 1]. u is 0 at the centre and 1 at either edge.
 * Zero at the centre and the edges, peak (1) at u = 0.5.
 */
export function barEnvelope(index, barCount) {
  if (!(barCount > 1)) return 0;
  const c = (barCount - 1) / 2;
  const u = Math.abs(index - c) / c;
  if (!(u > 0) || u >= 1) return 0;
  return Math.min(1, Math.max(0, Math.sin(Math.PI * u))) ** 0.8;
}

/**
 * Bar heights in canvas pixels. Bar i and bar n-1-i share one spectrum bin
 * from the lower part of the spectrum. Heights lie in [min, max] and never
 * decrease when the data increases.
 */
export function barHeights(data, canvasHeight, barCount = BAR_COUNT) {
  const n = barCount;
  const min = BAR_MIN_HEIGHT_FRACTION * canvasHeight;
  const max = BAR_MAX_HEIGHT_FRACTION * canvasHeight;
  const len = data ? data.length : 0;
  const usable = Math.max(1, Math.floor(len * 0.75));
  const c = (n - 1) / 2;
  const heights = new Array(n);
  for (let i = 0; i < n; i++) {
    const j = Math.min(i, n - 1 - i); // canonical index so mirrors match exactly
    const u = c > 0 ? Math.abs(j - c) / c : 0;
    const bin = Math.min(usable - 1, Math.floor(u * usable));
    const raw = len > 0 ? Number(data[bin]) : 0;
    const level = Math.min(1, Math.max(0, (Number.isNaN(raw) ? 0 : raw) / 255));
    const t = level * barEnvelope(j, n);
    heights[i] = min + (max - min) * t;
  }
  return heights;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

/** Start y for a particle: below the bottom edge when `below`, else anywhere on screen. */
function spawnY(height, extent, rand, below) {
  if (below) return height + extent + 1 + rand() * height * 0.25;
  return rand() * height;
}

/**
 * Create a Heart_Particle. `rand` returns a number in [0, 1).
 * With `below` true the heart starts under the bottom edge (y > height).
 * `x` is the swayed position; `baseX` is the sway centre.
 */
export function makeHeart(width, height, rand, below = false) {
  const size = lerp(HEART_SIZE[0], HEART_SIZE[1], rand());
  const baseX = rand() * width;
  return {
    x: baseX,
    baseX,
    y: spawnY(height, size, rand, below),
    size,
    speed: lerp(15, 60, rand()),
    alpha: lerp(0.3, 0.9, rand()),
    phase: rand() * Math.PI * 2,
    swayAmp: lerp(5, 25, rand()),
    swayFreq: lerp(0.5, 2, rand()),
    age: 0,
  };
}

/** Create a Bokeh_Orb. Same conventions as makeHeart. */
export function makeOrb(width, height, rand, below = false) {
  const radius = lerp(ORB_RADIUS[0], ORB_RADIUS[1], rand());
  return {
    x: rand() * width,
    y: spawnY(height, radius, rand, below),
    radius,
    speed: lerp(8, 35, rand()),
    alpha: lerp(0.08, 0.35, rand()),
    hue: 0,
  };
}

/**
 * Advance one particle (heart or orb) by dt seconds and return a new object.
 * A particle fully above the top edge is replaced by a new one below the bottom edge.
 */
export function stepParticle(p, dt, width, height, rand) {
  const extent = 'radius' in p ? p.radius : p.size;
  if (p.y + extent < 0) {
    return 'radius' in p ? makeOrb(width, height, rand, true) : makeHeart(width, height, rand, true);
  }
  const next = { ...p, y: p.y - p.speed * dt };
  if ('baseX' in p) {
    next.age = p.age + dt;
    next.x = p.baseX + Math.sin(p.phase + next.age * p.swayFreq) * p.swayAmp;
  }
  return next;
}

function clamp01(v) {
  return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0;
}

/** Heart draw scale: 1 at bass 0, MAX_HEART_SCALE at bass 1. */
export function heartDrawScale(bass) {
  return 1 + (MAX_HEART_SCALE - 1) * clamp01(bass);
}

/** Heart shadowBlur: 15 at bass 0, 30 at bass 1. */
export function heartGlow(bass) {
  return 15 + 15 * clamp01(bass);
}

/** Bottom glow intensity in [0, 1]: slow pulse in [0.06, 0.18] at bass 0, else 0.2 + 0.6 * bass. */
export function glowIntensity(timeSeconds, bass) {
  const b = clamp01(bass);
  if (b === 0) {
    const t = Number.isFinite(timeSeconds) ? timeSeconds : 0;
    return 0.12 + 0.06 * Math.sin(t * 1.2);
  }
  return 0.2 + 0.6 * b;
}


const DEMO_TICK_MS = 25;
const DEMO_LOOKAHEAD_S = 0.1;

export const DEFAULT_PHOTO = photoUrls[0] ?? null;
export const FALLBACK_BACKGROUND = '#120a10';

const glassStyle = {
  background: 'rgba(255,255,255,0.12)',
  backdropFilter: 'blur(10px)',
  WebkitBackdropFilter: 'blur(10px)',
  border: '1px solid rgba(255,255,255,0.25)',
  borderRadius: 12,
  color: '#fff',
  padding: '8px 14px',
  fontSize: 14,
  cursor: 'pointer',
};

const cornerStyle = {
  position: 'absolute',
  top: 12,
  zIndex: 2,
  display: 'flex',
  gap: 8,
  alignItems: 'center',
};

export default function VisualizerCard({ defaultPhoto = DEFAULT_PHOTO } = {}) {
  const [themeName, setThemeName] = useState('emerald');
  const [photoUrl, setPhotoUrl] = useState(null);
  const [defaultFailed, setDefaultFailed] = useState(false);
  const themeRef = useRef(THEMES.emerald);
  const canvasRef = useRef(null);
  const photoUrlRef = useRef(null);
  const mountedRef = useRef(true);
  const [playing, setPlaying] = useState(false);
  const [errorText, setErrorText] = useState('');
  const ctxRef = useRef(null); // { audioContext, analyser, mediaSource, audioEl, demo }
  const playingRef = useRef(false);
  const audioUrlRef = useRef(null);
  const webAudioFailedRef = useRef(false);

  const rootRef = useRef(null);
  const particlesRef = useRef(null); // { hearts, orbs }
  const sizeRef = useRef({ width: 1, height: 1 });
  const rafRef = useRef(0);

  themeRef.current = THEMES[themeName];

  // Canvas loop, drawing and resizing.
  useEffect(() => {
    const canvas = canvasRef.current;
    const root = rootRef.current;
    let ctx = null;
    try {
      ctx = canvas && canvas.getContext ? canvas.getContext('2d') : null;
    } catch {
      ctx = null;
    }
    if (!canvas || !ctx) return undefined;

    const rand = Math.random;
    let dpr = 1;
    let mql = null;
    let onDprChange = null;
    let ro = null;
    let last = null;
    let data = new Uint8Array(FFT_SIZE / 2);
    const zeros = new Uint8Array(FFT_SIZE / 2);

    function initParticles(w, h) {
      const hearts = [];
      const orbs = [];
      for (let i = 0; i < HEART_COUNT; i++) hearts.push(makeHeart(w, h, rand));
      for (let i = 0; i < ORB_COUNT; i++) orbs.push(makeOrb(w, h, rand));
      particlesRef.current = { hearts, orbs };
    }

    function resize() {
      const rect = root && root.getBoundingClientRect ? root.getBoundingClientRect() : null;
      const w = (rect && rect.width) || (root && root.clientWidth) || 0;
      const h = (rect && rect.height) || (root && root.clientHeight) || 0;
      dpr = (typeof window !== 'undefined' && window.devicePixelRatio) || 1;
      canvas.width = bufferSize(w, dpr);
      canvas.height = bufferSize(h, dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      sizeRef.current = { width: Math.max(1, w), height: Math.max(1, h) };
      if (!particlesRef.current) initParticles(sizeRef.current.width, sizeRef.current.height);
    }

    function armDprListener() {
      if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
      try {
        mql = window.matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
        if (!mql) return;
        onDprChange = () => {
          if (mql && mql.removeEventListener) mql.removeEventListener('change', onDprChange);
          resize();
          armDprListener();
        };
        if (mql.addEventListener) mql.addEventListener('change', onDprChange);
      } catch {
        mql = null;
        onDprChange = null;
      }
    }

    function heartPath(s) {
      ctx.beginPath();
      ctx.moveTo(0, s * 0.35);
      ctx.bezierCurveTo(0, 0, -s * 0.5, 0, -s * 0.5, s * 0.35);
      ctx.bezierCurveTo(-s * 0.5, s * 0.7, 0, s * 0.85, 0, s);
      ctx.bezierCurveTo(0, s * 0.85, s * 0.5, s * 0.7, s * 0.5, s * 0.35);
      ctx.bezierCurveTo(s * 0.5, 0, 0, 0, 0, s * 0.35);
      ctx.closePath();
    }

    function radial(x, y, r, rgb, a) {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a})`);
      g.addColorStop(1, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0)`);
      return g;
    }

    function draw(timeS, bass, bars) {
      const { width, height } = sizeRef.current;
      const theme = themeRef.current;
      const { hearts, orbs } = particlesRef.current;
      ctx.clearRect(0, 0, width, height);

      // Bottom_Glow
      const gi = glowIntensity(timeS, bass);
      ctx.fillStyle = radial(width / 2, height, Math.max(width, height) * 0.6, theme.rgb, gi);
      ctx.fillRect(0, 0, width, height);

      // Bokeh_Orbs
      for (const o of orbs) {
        ctx.fillStyle = radial(o.x, o.y, o.radius, theme.rgb, o.alpha);
        ctx.beginPath();
        ctx.arc(o.x, o.y, o.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Heart_Particles
      const scale = heartDrawScale(bass);
      const blur = heartGlow(bass);
      for (const p of hearts) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.scale(scale, scale);
        ctx.globalAlpha = p.alpha;
        ctx.shadowBlur = blur;
        ctx.shadowColor = theme.hex;
        ctx.strokeStyle = theme.hex;
        ctx.fillStyle = `rgba(${theme.rgb[0]},${theme.rgb[1]},${theme.rgb[2]},0.25)`;
        ctx.lineWidth = 1.5;
        heartPath(p.size);
        ctx.fill();
        ctx.stroke();

        // Layered detail: an inner outline and a small glossy highlight.
        const s = p.size;
        ctx.save();
        ctx.translate(0, s * 0.15);
        ctx.globalAlpha = p.alpha * 0.55;
        ctx.lineWidth = 0.8;
        heartPath(s * 0.7);
        ctx.stroke();
        ctx.restore();

        ctx.save();
        ctx.translate(-s * 0.2, s * 0.08);
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        heartPath(s * 0.2);
        ctx.fill();
        ctx.restore();

        ctx.restore();
      }

      // Spectrum_Bars
      const n = bars.length;
      const slot = width / n;
      const barW = Math.max(1, slot * 0.6);
      ctx.save();
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = 'rgba(255,255,255,0.6)';
      ctx.shadowBlur = 8;
      for (let i = 0; i < n; i++) {
        const bh = bars[i];
        const x = i * slot + (slot - barW) / 2;
        const y = height - bh;
        ctx.beginPath();
        if (typeof ctx.roundRect === 'function') ctx.roundRect(x, y, barW, bh, barW / 2);
        else ctx.rect(x, y, barW, bh);
        ctx.fill();
      }
      ctx.restore();
    }

    function frame(now) {
      if (typeof requestAnimationFrame === 'function') {
        rafRef.current = requestAnimationFrame(frame);
      }
      const dt = last == null ? 0 : clampDt((now - last) / 1000);
      last = now;
      const g = ctxRef.current;
      const isPlaying = playingRef.current;
      let bass = 0;
      let spectrum = zeros;
      let sampleRate = 44100;
      if (isPlaying && g && g.analyser && typeof g.analyser.getByteFrequencyData === 'function') {
        if (data.length !== g.analyser.frequencyBinCount && g.analyser.frequencyBinCount > 0) {
          data = new Uint8Array(g.analyser.frequencyBinCount);
        }
        g.analyser.getByteFrequencyData(data);
        spectrum = data;
        sampleRate = (g.audioContext && g.audioContext.sampleRate) || sampleRate;
        bass = bassLevel(data, sampleRate, true);
      }
      const { width, height } = sizeRef.current;
      const ps = particlesRef.current;
      ps.hearts = ps.hearts.map((p) => stepParticle(p, dt, width, height, rand));
      ps.orbs = ps.orbs.map((p) => stepParticle(p, dt, width, height, rand));
      draw(now / 1000, bass, barHeights(spectrum, height));
    }

    resize();
    if (typeof ResizeObserver !== 'undefined' && root) {
      try {
        ro = new ResizeObserver(() => resize());
        ro.observe(root);
      } catch {
        ro = null;
      }
    }
    armDprListener();
    if (typeof requestAnimationFrame === 'function') {
      rafRef.current = requestAnimationFrame(frame);
    }

    return () => {
      if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(rafRef.current);
      if (ro) ro.disconnect();
      if (mql && onDprChange && mql.removeEventListener) {
        mql.removeEventListener('change', onDprChange);
      }
    };
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(rafRef.current);
      const g = ctxRef.current;
      if (g) {
        if (g.demo) {
          clearInterval(g.demo.timer);
          g.demo = null;
        }
        if (g.audioEl) {
          try {
            g.audioEl.pause();
            g.audioEl.removeAttribute('src');
            g.audioEl.src = '';
          } catch {
            /* ignore */
          }
        }
        if (g.audioContext && typeof g.audioContext.close === 'function') {
          try {
            const r = g.audioContext.close();
            if (r && typeof r.catch === 'function') r.catch(() => {});
          } catch {
            /* ignore */
          }
        }
      }
      // Drop the closed graph so a StrictMode re-mount builds a fresh one.
      ctxRef.current = null;
      playingRef.current = false;
      webAudioFailedRef.current = false;
      if (photoUrlRef.current) URL.revokeObjectURL(photoUrlRef.current);
      photoUrlRef.current = null;
      if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    };
  }, []);

  function onPhotoChange(e) {
    const input = e.target;
    const file = input.files && input.files[0];
    input.value = '';
    if (!file || classifyFile(file) !== 'image') return;
    const url = URL.createObjectURL(file);
    const probe = new Image();
    probe.onload = () => {
      if (!mountedRef.current) {
        URL.revokeObjectURL(url);
        return;
      }
      const old = photoUrlRef.current;
      photoUrlRef.current = url;
      setPhotoUrl(url);
      if (old) URL.revokeObjectURL(old);
    };
    probe.onerror = () => URL.revokeObjectURL(url);
    probe.src = url;
  }

  // ---- Audio graph (created only inside user-action handlers) ----

  function ensureAudio() {
    let g = ctxRef.current;
    if (!g) {
      g = { audioContext: null, analyser: null, mediaSource: null, audioEl: null, demo: null };
      ctxRef.current = g;
    }
    if (!g.audioContext && !webAudioFailedRef.current) {
      try {
        const Ctor = window.AudioContext || window.webkitAudioContext;
        if (!Ctor) throw new Error('Web Audio API unavailable');
        const audioContext = new Ctor();
        const analyser = audioContext.createAnalyser();
        analyser.fftSize = FFT_SIZE;
        analyser.connect(audioContext.destination);
        g.audioContext = audioContext;
        g.analyser = analyser;
      } catch {
        webAudioFailedRef.current = true;
        g.audioContext = null;
        g.analyser = null;
      }
    }
    if (!g.audioEl) {
      const el = new Audio();
      el.loop = true;
      g.audioEl = el;
    }
    if (g.audioContext && g.analyser && !g.mediaSource) {
      try {
        g.mediaSource = g.audioContext.createMediaElementSource(g.audioEl);
        g.mediaSource.connect(g.analyser);
      } catch {
        g.mediaSource = null;
      }
    }
    if (g.audioContext && typeof g.audioContext.resume === 'function') {
      try {
        const r = g.audioContext.resume();
        if (r && typeof r.catch === 'function') r.catch(() => {});
      } catch {
        /* ignore */
      }
    }
    return g;
  }

  function scheduleKick(g, time) {
    const { audioContext: ac, analyser } = g;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, time);
    osc.frequency.exponentialRampToValueAtTime(45, time + 0.12);
    gain.gain.setValueAtTime(0.9, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.25);
    osc.connect(gain);
    gain.connect(analyser);
    osc.start(time);
    osc.stop(time + 0.3);
  }

  function stopDemo() {
    const g = ctxRef.current;
    if (g && g.demo) {
      clearInterval(g.demo.timer);
      g.demo = null;
    }
  }

  function startDemo(g) {
    stopDemo();
    if (!g.audioContext || !g.analyser) return false;
    const beat = 60 / DEMO_BPM;
    const demo = { next: g.audioContext.currentTime + 0.05, timer: null };
    const tick = () => {
      if (g.demo !== demo) return;
      const horizon = g.audioContext.currentTime + DEMO_LOOKAHEAD_S;
      while (demo.next < horizon) {
        scheduleKick(g, demo.next);
        demo.next += beat;
      }
    };
    g.demo = demo;
    tick();
    demo.timer = setInterval(tick, DEMO_TICK_MS);
    return true;
  }

  function setPlayingState(value) {
    playingRef.current = value;
    setPlaying(value);
  }

  function playUploaded(g, url) {
    let result;
    try {
      result = g.audioEl.play();
    } catch {
      result = Promise.reject(new Error('play failed'));
    }
    Promise.resolve(result).catch(() => {
      if (!mountedRef.current || audioUrlRef.current !== url) return;
      setPlayingState(false);
      setErrorText('Could not play this audio file.');
    });
  }

  function onTogglePlay() {
    if (playingRef.current) {
      const g = ctxRef.current;
      if (g && g.audioEl) g.audioEl.pause();
      stopDemo();
      setPlayingState(false);
      return;
    }
    setErrorText('');
    const g = ensureAudio();
    if (audioUrlRef.current) {
      setPlayingState(true);
      playUploaded(g, audioUrlRef.current);
    } else if (startDemo(g)) {
      setPlayingState(true);
    } else {
      setErrorText('Audio is not available in this browser.');
    }
  }

  function onAudioChange(e) {
    const input = e.target;
    const file = input.files && input.files[0];
    input.value = '';
    if (!file || classifyFile(file) !== 'audio') return;
    const url = URL.createObjectURL(file);
    const old = audioUrlRef.current;
    audioUrlRef.current = url;
    if (old) URL.revokeObjectURL(old);
    setErrorText('');
    stopDemo();
    const g = ensureAudio();
    g.audioEl.loop = true;
    g.audioEl.src = url;
    setPlayingState(true);
    playUploaded(g, url);
  }

  function onThemeToggle() {
    const next = toggleTheme(themeName);
    themeRef.current = THEMES[next];
    setThemeName(next);
  }

  const src = photoUrl || (defaultFailed ? null : defaultPhoto);

  return (
    <div
      ref={rootRef}
      data-testid="visualizer-card"
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        background: FALLBACK_BACKGROUND,
      }}
    >
      {src && (
        <img
          src={src}
          alt=""
          onError={() => {
            if (!photoUrl) setDefaultFailed(true);
          }}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
          }}
        />
      )}
      <div
        data-testid="vignette"
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          background:
            'radial-gradient(ellipse at center, rgba(0,0,0,0) 40%, rgba(0,0,0,0.45) 100%)',
        }}
      />
      <canvas
        ref={canvasRef}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          pointerEvents: 'none',
        }}
      />
      <div data-testid="controls-left" style={{ ...cornerStyle, left: 12 }}>
        <label style={glassStyle}>
          Upload photo
          <input
            type="file"
            accept="image/*"
            onChange={onPhotoChange}
            style={{ position: 'absolute', opacity: 0, width: 1, height: 1 }}
          />
        </label>
        <label style={glassStyle}>
          Upload audio
          <input
            type="file"
            accept="audio/mpeg,audio/wav,.mp3,.wav"
            onChange={onAudioChange}
            style={{ position: 'absolute', opacity: 0, width: 1, height: 1 }}
          />
        </label>
      </div>
      {errorText && (
        <div
          role="alert"
          style={{ ...glassStyle, position: 'absolute', zIndex: 2, bottom: 12, left: 12, cursor: 'default' }}
        >
          {errorText}
        </div>
      )}
      <div data-testid="controls-right" style={{ ...cornerStyle, right: 12 }}>
        <button type="button" style={glassStyle} onClick={onTogglePlay}>
          {playing ? 'Pause' : 'Play'}
        </button>
        <button type="button" style={glassStyle} onClick={onThemeToggle}>
          {themeName === 'emerald' ? 'Theme: Emerald' : 'Theme: Crimson'}
        </button>
      </div>
    </div>
  );
}
