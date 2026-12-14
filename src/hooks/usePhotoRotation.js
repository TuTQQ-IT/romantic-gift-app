import { useCallback, useEffect, useReducer, useState } from 'react';
import { initPhotoState, photoReducer } from '../logic/photoRotation.js';
import { PHOTO_INTERVAL_MS } from '../config.js';

// Preloads the Couple_Photos and rotates the shown one (Requirements 4.3 - 4.7).
// stepRef (optional) holds how many photos are on screen, so each turn moves on
// by a whole page. Without it the rotation moves one photo at a time.
export function usePhotoRotation(photoUrls, active, stepRef) {
  const [state, dispatch] = useReducer(photoReducer, photoUrls.length, initPhotoState);
  // Natural pixel size of each loaded photo, by index (used to lay out frames).
  const [sizes, setSizes] = useState({});

  // Start loading every photo on mount. Results after unmount are ignored.
  useEffect(() => {
    let cancelled = false;
    const images = photoUrls.map((url, index) => {
      const img = new Image();
      img.onload = () => {
        const markLoaded = () => {
          if (cancelled) return;
          setSizes((s) => ({ ...s, [index]: { w: img.naturalWidth || 0, h: img.naturalHeight || 0 } }));
          dispatch({ type: 'PHOTO_LOADED', index });
        };
        // Decode before the photo counts as loaded, so the first paint of a
        // page does not decode a multi-megapixel JPEG on the main thread.
        // A failed decode is not fatal: the photo still shows, just later.
        if (typeof img.decode === 'function') img.decode().catch(() => {}).then(markLoaded);
        else markLoaded();
      };
      img.onerror = () => {
        if (!cancelled) dispatch({ type: 'PHOTO_FAILED', index });
      };
      img.src = url;
      return img;
    });
    return () => {
      cancelled = true;
      images.forEach((img) => {
        img.onload = null;
        img.onerror = null;
      });
    };
    // The photo list is fixed for the life of the page, so this runs once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadedCount = state.statuses.filter((s) => s === 'loaded').length;
  const shouldRotate = active && loadedCount >= 2;

  // Counts timer firings, so the timer restarts even when the shown photo stays the same.
  const [turn, setTurn] = useState(0);

  const current = state.current;

  // One timer per shown page; restarts whenever the shown photo changes.
  useEffect(() => {
    if (!shouldRotate) return undefined;
    const id = setTimeout(() => {
      // Advance by a whole page: one TICK for every photo that is on screen.
      const steps = Math.max(1, Math.floor(stepRef?.current ?? 1));
      for (let i = 0; i < steps; i++) dispatch({ type: 'TICK' });
      setTurn((t) => t + 1);
    }, PHOTO_INTERVAL_MS);
    return () => clearTimeout(id);
  }, [shouldRotate, current, turn, stepRef]);

  const onPhotoError = useCallback(() => {
    if (current !== null) dispatch({ type: 'PHOTO_FAILED', index: current });
  }, [current]);

  const currentUrl = current === null ? null : photoUrls[current] ?? null;
  return { currentUrl, onPhotoError, currentIndex: current, statuses: state.statuses, sizes };
}
