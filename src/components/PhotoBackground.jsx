import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { FALLBACK_COLOUR } from '../config.js';
import { usePhotoRotation } from '../hooks/usePhotoRotation.js';
import FloatingHearts from './FloatingHearts.jsx';
import { musicZoneHeight } from '../logic/musicZone.js';
import { FRAME_BORDER, MAX_PER_ROW, layoutRow, sideMargin } from '../logic/photoLayout.js';

// Length of the page cross-fade. The styles read it as --photo-fade, which is
// set on the root element below, so this is the only place it is written.
export const PHOTO_FADE_MS = 3500;

// Frames of one page arrive one after another, this many seconds apart.
const FRAME_STAGGER_S = 0.6;

// Tighter spacing on phones so photos can stay larger.
const COMPACT_WIDTH = 600;
const COMPACT_LAYOUT = { border: 8, gap: 12, margin: 14 };

// Used when the browser reports no natural size (should not happen for real images).
const FALLBACK_SIZE = { w: 1200, h: 900 };

function useViewportSize() {
  const read = () => ({ w: window.innerWidth || 0, h: window.innerHeight || 0 });
  const [size, setSize] = useState(read);
  useEffect(() => {
    const onResize = () => setSize(read());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return size;
}

// A tiny tilt per photo, stable for the same photo, so frames look hand placed.
function tiltFor(url) {
  let h = 0;
  for (let i = 0; i < url.length; i++) h = (h * 31 + url.charCodeAt(i)) | 0;
  return ((Math.abs(h) % 5) - 2) * 0.6; // -1.2deg .. +1.2deg
}

export default function PhotoBackground({ photoUrls, active }) {
  // How many photos are on screen. The rotation moves on by this many each turn.
  const stepRef = useRef(1);
  const { currentUrl, currentIndex, statuses, sizes, onPhotoError } = usePhotoRotation(
    photoUrls,
    active,
    stepRef,
  );
  const viewport = useViewportSize();

  // Height of the music strip at the bottom. CSS sets it (--music-zone), so it
  // is measured; where there is no layout to measure, the same sum is used.
  const zoneRef = useRef(null);
  const [measuredZone, setMeasuredZone] = useState(0);
  useLayoutEffect(() => {
    const height = zoneRef.current ? zoneRef.current.offsetHeight : 0;
    setMeasuredZone(height > 0 ? height : 0);
  }, [viewport]);
  const zoneHeight = measuredZone > 0 ? measuredZone : musicZoneHeight(viewport);

  // The frames of the current page: the current photo and the loaded ones after
  // it. A page never wraps round to the start, so no photo shows twice.
  const frames = useMemo(() => {
    if (currentIndex === null) return [];
    const picked = [];
    for (let index = currentIndex; index < photoUrls.length && picked.length < MAX_PER_ROW; index++) {
      if (statuses[index] !== 'loaded') continue;
      const size = sizes[index] && sizes[index].w > 0 && sizes[index].h > 0 ? sizes[index] : FALLBACK_SIZE;
      picked.push({ url: photoUrls[index], w: size.w, h: size.h });
    }
    // The photos only use the area above the music strip. Phones get tight
    // spacing; laptop and desktop screens get wider margins left and right.
    const compact = viewport.w <= COMPACT_WIDTH || viewport.h <= 480;
    const { items } = layoutRow(
      picked,
      { w: viewport.w, h: viewport.h - zoneHeight },
      compact ? COMPACT_LAYOUT : { marginX: sideMargin(viewport.w) },
    );
    const border = compact ? COMPACT_LAYOUT.border : FRAME_BORDER;
    return items.map((item, i) => ({ ...item, border, url: picked[i].url }));
  }, [photoUrls, currentIndex, statuses, sizes, viewport, zoneHeight]);

  useEffect(() => {
    stepRef.current = Math.max(1, frames.length);
  }, [frames]);

  // A page is everything shown for one turn. When the current photo changes,
  // the old page stays for a moment and fades out while the new one fades in.
  // A layout change inside the same page (a late photo, a resize) updates it in place.
  const [pages, setPages] = useState({ prev: null, cur: null });
  useEffect(() => {
    setPages((p) => {
      if (currentUrl === null) return p.prev || p.cur ? { prev: null, cur: null } : p;
      if (p.cur && p.cur.url === currentUrl) return { ...p, cur: { ...p.cur, frames } };
      return { prev: p.cur, cur: { id: p.cur ? p.cur.id + 1 : 0, url: currentUrl, frames } };
    });
  }, [currentUrl, frames]);

  const prevId = pages.prev ? pages.prev.id : null;
  useEffect(() => {
    if (prevId === null) return undefined;
    const timer = setTimeout(
      () => setPages((p) => (p.prev && p.prev.id === prevId ? { ...p, prev: null } : p)),
      PHOTO_FADE_MS,
    );
    return () => clearTimeout(timer);
  }, [prevId]);

  const { prev, cur } = pages;

  return (
    <div
      className="photo-background"
      style={{ backgroundColor: FALLBACK_COLOUR, '--photo-fade': `${PHOTO_FADE_MS}ms` }}
    >
      {prev && (
        <img key={prev.id} className="photo-backdrop photo-backdrop-out" src={prev.url} alt="" />
      )}
      {cur && (
        <img
          key={cur.id}
          className="photo-backdrop photo-backdrop-in"
          src={cur.url}
          alt=""
          onError={onPhotoError}
        />
      )}

      <div className="photo-tint" aria-hidden="true" />
      <div className="photo-glow" aria-hidden="true" />
      <div className="photo-vignette" aria-hidden="true" />
      <FloatingHearts />

      <div className="photo-frames">
        {prev && <PhotoPage key={prev.id} page={prev} leaving />}
        {cur && <PhotoPage key={cur.id} page={cur} />}
      </div>

      {/* invisible spacer: the area kept free for the music bar, measured above */}
      <div ref={zoneRef} className="music-zone" aria-hidden="true" />
    </div>
  );
}

function PhotoPage({ page, leaving = false }) {
  return (
    <div className={leaving ? 'photo-page photo-page-out' : 'photo-page'}>
      {page.frames.map((f, i) => (
        <div
          key={f.url}
          className="photo-slot"
          style={{ width: f.outerW, height: f.outerH, transform: `translate(${f.x}px, ${f.y}px)` }}
        >
          <figure
            className="photo-frame"
            style={{
              padding: f.border,
              '--tilt': `${tiltFor(f.url)}deg`,
              '--stagger': `${i * FRAME_STAGGER_S}s`,
            }}
          >
            <img src={f.url} alt="" width={f.innerW} height={f.innerH} />
          </figure>
        </div>
      ))}
    </div>
  );
}
