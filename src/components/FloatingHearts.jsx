// Small hearts that drift from the bottom of the screen to the top.
// Pure CSS animation: the config below is computed once, so there is no
// per-frame JavaScript and no re-render while the hearts fly.
import { memo, useMemo } from 'react';

export const HEART_TOTAL = 36;
const COLOURS = ['#68e62e', '#8cf25a', '#b6ff8f', '#4fd11a', '#d9ffc4'];

// Deterministic 0..1 value for (index, salt), so the layout is stable and testable.
function unit(index, salt) {
  const v = Math.sin(index * 12.9898 + salt * 78.233) * 43758.5453;
  return v - Math.floor(v);
}

export function buildHearts(count = HEART_TOTAL) {
  const hearts = [];
  for (let i = 0; i < count; i++) {
    const duration = 9 + unit(i, 1) * 9; // 9s .. 18s to cross the screen
    hearts.push({
      id: i,
      left: ((i + unit(i, 2) * 0.8) / count) * 100, // spread across the width
      size: 10 + unit(i, 3) * 20, // px
      duration,
      delay: -unit(i, 4) * duration, // negative: already mid-flight on first paint
      sway: (unit(i, 5) - 0.5) * 80, // px drift left or right
      opacity: 0.35 + unit(i, 6) * 0.45,
      colour: COLOURS[Math.floor(unit(i, 7) * COLOURS.length)],
    });
  }
  return hearts;
}

function FloatingHearts({ count = HEART_TOTAL }) {
  const hearts = useMemo(() => buildHearts(count), [count]);
  return (
    <div className="floating-hearts" aria-hidden="true">
      {hearts.map((h) => (
        <span
          key={h.id}
          className="floating-heart"
          style={{
            left: `${h.left}%`,
            fontSize: `${h.size}px`,
            color: h.colour,
            '--float-opacity': h.opacity,
            '--float-sway': `${h.sway}px`,
            animationDuration: `${h.duration}s`,
            animationDelay: `${h.delay}s`,
          }}
        >
          ♥
        </span>
      ))}
    </div>
  );
}

export default memo(FloatingHearts);
