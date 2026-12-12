// Pure audio maths for the music bar: turns one frame of frequency data from
// the analyser into one level per bar, the way a studio equaliser does.
// No Web Audio and no DOM here, so everything can be unit tested.

export const MIN_HZ = 40; // lowest frequency shown (left end of the bar)
export const MAX_HZ = 16000; // highest frequency shown (right end of the bar)
export const NOISE_FLOOR = 0.2; // share of the byte range treated as silence
export const TREBLE_TILT = 0.7; // extra gain at the right end: music has less energy up there
export const CONTRAST = 1.5; // above 1, loud bands stand out from quiet ones
export const ATTACK_MS = 25; // a bar reaches a louder level this fast
export const RELEASE_MS = 260; // and falls back this slowly
export const MAX_STEP_MS = 100; // longest time step, e.g. after the tab was hidden

const clamp01 = (n) => (Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0);

/**
 * Split the spectrum into `count` bands of bins, spaced like musical pitch
 * (each band is wider than the one before) between minHz and maxHz.
 * Returns [{ from, to }] with `to` exclusive. Every band has at least one bin.
 * Bass bands that would be narrower than one bin get one bin each, and the
 * rest are respaced, so no two neighbours repeat the same bin while bins last.
 */
export function bandEdges(count, binCount, sampleRate, { minHz = MIN_HZ, maxHz = MAX_HZ } = {}) {
  if (!(count >= 1) || !(binCount >= 1) || !(sampleRate > 0)) return [];
  const binHz = sampleRate / 2 / binCount;
  const lastBin = Math.max(1, Math.min(binCount, Math.round(maxHz / binHz))); // exclusive end
  // Bin 0 holds the constant offset, not sound, so it is skipped when possible.
  let from = Math.min(lastBin - 1, Math.max(1, Math.round(minHz / binHz)));
  const edges = [];
  for (let i = 0; i < count; i++) {
    const remaining = count - i;
    // The equal-ratio step that reaches lastBin in the bands that are left.
    // (from is 0 only when the spectrum has a single bin.)
    const target = from > 0 ? Math.round(from * Math.pow(lastBin / from, 1 / remaining)) : 1;
    const to = Math.min(lastBin, Math.max(from + 1, target));
    edges.push({ from, to });
    from = Math.min(to, lastBin - 1); // out of bins: later bands repeat the last one
  }
  return edges;
}

/**
 * Level 0..1 of one band. `mean` is the mean byte of its bins (0..255, linear
 * in decibels) and `position` is 0 at the bass end and 1 at the treble end.
 */
export function bandLevel(mean, position) {
  const aboveFloor = Math.max(0, clamp01(mean / 255) - NOISE_FLOOR) / (1 - NOISE_FLOOR);
  const tilted = Math.min(1, aboveFloor * (1 + TREBLE_TILT * clamp01(position)));
  return Math.pow(tilted, CONTRAST);
}

/** One level per band for a frame of byte frequency data. Fills and returns `out`. */
export function bandLevels(data, edges, out = new Array(edges.length)) {
  const length = data ? data.length : 0;
  const last = Math.max(1, edges.length - 1);
  for (let i = 0; i < edges.length; i++) {
    const { from, to } = edges[i];
    let sum = 0;
    for (let bin = from; bin < to; bin++) sum += bin < length ? data[bin] : 0;
    out[i] = bandLevel(sum / Math.max(1, to - from), i / last);
  }
  return out;
}

/**
 * Per-band smoothing with a fast attack and a slow release. It works in real
 * time (milliseconds), so the bars move the same on a 60 Hz and a 120 Hz screen.
 * update(targets, dtMs) returns the smoothed levels; null targets mean silence.
 */
export function createBandSmoother(count, { attackMs = ATTACK_MS, releaseMs = RELEASE_MS } = {}) {
  const values = new Array(count).fill(0);
  return {
    update(targets, dtMs) {
      const dt = Number.isFinite(dtMs) ? Math.min(MAX_STEP_MS, Math.max(0, dtMs)) : 0;
      const up = 1 - Math.exp(-dt / attackMs);
      const down = 1 - Math.exp(-dt / releaseMs);
      for (let i = 0; i < count; i++) {
        const target = targets ? clamp01(targets[i]) : 0;
        values[i] += (target - values[i]) * (target > values[i] ? up : down);
      }
      return values;
    },
  };
}
