// The Music_Bar: a line of equaliser bars that follows the Song.
// Each bar shows one frequency band of the Song, bass on the left and treble
// on the right. The bars stand on a fixed baseline and only their tops move.
// The animation loop writes the bar sizes straight to the DOM every frame, so
// React state is never touched.
import { useCallback, useEffect, useRef } from 'react';
import { barRect, buildBars } from '../logic/musicBars.js';
import { bandEdges, bandLevels, createBandSmoother } from '../logic/spectrumBands.js';
import MusicBarArt from './MusicBarArt.jsx';

const BARS = buildBars();
const FIRST_FRAME_MS = 1000 / 60; // time step assumed for the very first frame

export default function MusicBar({ player }) {
  const barEls = useRef([]);

  // Ref callbacks are cached per index so the memoised artwork keeps stable props.
  const refCache = useRef([]);
  const setBarRef = useCallback((i) => {
    if (!refCache.current[i]) {
      refCache.current[i] = (node) => {
        barEls.current[i] = node;
      };
    }
    return refCache.current[i];
  }, []);

  useEffect(() => {
    const smoother = createBandSmoother(BARS.length);
    const targets = new Array(BARS.length).fill(0);
    // The bands depend on the size of the spectrum and the sample rate, which
    // are only known once the Song plays, so they are worked out on first use.
    let edges = [];
    let edgesFor = '';
    let lastTime = null;
    let frameId = 0;

    const readLevels = () => {
      const data = player.getSpectrum();
      if (!data || data.length === 0) return null;
      const sampleRate = player.getSampleRate();
      const key = `${data.length}@${sampleRate}`;
      if (key !== edgesFor) {
        edges = bandEdges(BARS.length, data.length, sampleRate);
        edgesFor = key;
      }
      return edges.length === BARS.length ? bandLevels(data, edges, targets) : null;
    };

    const tick = (now) => {
      const timed = Number.isFinite(now);
      const dt = timed && lastTime !== null ? now - lastTime : FIRST_FRAME_MS;
      if (timed) lastTime = now;

      const levels = smoother.update(readLevels(), dt);
      for (let i = 0; i < BARS.length; i++) {
        const el = barEls.current[i];
        if (!el) continue;
        const rect = barRect(BARS[i], levels[i]);
        el.setAttribute('y', String(rect.y));
        el.setAttribute('height', String(rect.drawHeight));
        el.setAttribute('fill-opacity', String(rect.opacity));
      }
      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [player]);

  return (
    <div className="music-bar" aria-hidden="true">
      <MusicBarArt bars={BARS} setBarRef={setBarRef} />
    </div>
  );
}
