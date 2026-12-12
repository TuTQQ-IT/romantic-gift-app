// Rules for which Couple_Photo is shown (Requirements 4.3 - 4.8).
// State shape: { statuses: Array<'loading' | 'loaded' | 'failed'>, current: number | null }

export function initPhotoState(count) {
  return { statuses: Array.from({ length: count }, () => 'loading'), current: null };
}

export function nextPhoto(statuses, current) {
  const n = statuses.length;
  if (n === 0) return null;
  if (current === null || current === undefined) {
    for (let i = 0; i < n; i++) {
      if (statuses[i] === 'loaded') return i;
    }
    return null;
  }
  // Positions after `current`, wrapping around, ending at `current` itself.
  for (let step = 1; step <= n; step++) {
    const i = (current + step) % n;
    if (statuses[i] === 'loaded') return i;
  }
  return null;
}

export function photoReducer(state, event) {
  const { statuses, current } = state;
  switch (event.type) {
    case 'PHOTO_LOADED': {
      const i = event.index;
      if (!(i >= 0 && i < statuses.length)) return state;
      if (statuses[i] === 'failed') return state;
      const next = statuses.slice();
      next[i] = 'loaded';
      return { statuses: next, current: current === null ? i : current };
    }
    case 'PHOTO_FAILED': {
      const i = event.index;
      if (!(i >= 0 && i < statuses.length)) return state;
      const next = statuses.slice();
      next[i] = 'failed';
      return {
        statuses: next,
        current: i === current ? nextPhoto(next, current) : current,
      };
    }
    case 'TICK':
      return { statuses, current: nextPhoto(statuses, current) };
    default:
      return state;
  }
}
