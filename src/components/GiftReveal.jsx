// A burst of light, two rings and a spray of hearts that plays once over the
// Gift_Screen when the gift opens. Decorative only: it sits on top, takes no
// clicks and does not delay the Gift_Screen. The motion is pure CSS
// (styles.css); this component only places the hearts and removes itself.
import { useEffect, useMemo, useState } from 'react';

// The overlay is removed after this long. Every animation in it (the hearts
// below, and the flash and rings in styles.css) must have ended by then.
export const GIFT_REVEAL_MS = 2400;
export const BURST_COUNT = 18;

const COLOURS = ['#68e62e', '#8cf25a', '#b6ff8f', '#4fd11a', '#d9ffc4'];
// Stepping round the circle by the golden angle spreads any number of hearts
// evenly, with no two in the same direction.
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

const round2 = (n) => Math.round(n * 100) / 100;

/** Where each heart flies to and how. Deterministic, so the burst is the same every time. */
export function buildBurst(count = BURST_COUNT) {
  const hearts = [];
  for (let i = 0; i < count; i++) {
    const angle = i * GOLDEN_ANGLE;
    const distance = 26 + (i % 4) * 9; // vmin from the centre: 26 .. 53
    hearts.push({
      id: i,
      dx: round2(Math.cos(angle) * distance), // vmin
      dy: round2(Math.sin(angle) * distance), // vmin
      size: 14 + (i % 3) * 8, // px
      delay: round2((i % 5) * 0.04), // s
      duration: round2(1.3 + (i % 4) * 0.15), // s
      spin: (i % 2 === 0 ? 1 : -1) * (20 + (i % 3) * 15), // deg
      colour: COLOURS[i % COLOURS.length],
    });
  }
  return hearts;
}

export default function GiftReveal() {
  const [done, setDone] = useState(false);
  const hearts = useMemo(() => buildBurst(), []);

  useEffect(() => {
    const id = setTimeout(() => setDone(true), GIFT_REVEAL_MS);
    return () => clearTimeout(id);
  }, []);

  if (done) return null;

  return (
    <div className="gift-reveal" aria-hidden="true">
      <div className="gift-reveal-flash" />
      <div className="gift-reveal-ring" />
      <div className="gift-reveal-ring" />
      {hearts.map((h) => (
        <span
          key={h.id}
          className="gift-burst-heart"
          style={{
            fontSize: `${h.size}px`,
            color: h.colour,
            '--burst-x': `${h.dx}vmin`,
            '--burst-y': `${h.dy}vmin`,
            '--burst-spin': `${h.spin}deg`,
            '--burst-duration': `${h.duration}s`,
            '--burst-delay': `${h.delay}s`,
          }}
        >
          ♥
        </span>
      ))}
    </div>
  );
}
