// Artwork of the gift box on the Start_Screen. Decorative only: it sits inside
// the start button, which carries the label. CSS (styles.css) moves the lid
// and the light: a small "peek" while waiting, and the lid flying off when the
// gift opens.
import { useId } from 'react';

const RIBBON = '#efffe6';

export default function GiftBox() {
  const uid = useId().replace(/:/g, '');
  const bodyId = `${uid}-body`;
  const lidId = `${uid}-lid`;
  const lightId = `${uid}-light`;

  return (
    <svg className="gift-box" viewBox="0 0 120 120" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={bodyId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7df044" />
          <stop offset="1" stopColor="#3fb516" />
        </linearGradient>
        <linearGradient id={lidId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#b6ff8f" />
          <stop offset="1" stopColor="#68e62e" />
        </linearGradient>
        {/* brightest at the opening of the box, fading out upwards */}
        <linearGradient id={lightId} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#efffe6" stopOpacity="0.95" />
          <stop offset="0.55" stopColor="#8cf25a" stopOpacity="0.4" />
          <stop offset="1" stopColor="#8cf25a" stopOpacity="0" />
        </linearGradient>
      </defs>

      <ellipse className="gift-shadow" cx="60" cy="110" rx="40" ry="5" fill="#000" opacity="0.35" />

      {/* light that comes out of the box; drawn first so it rises from behind the lid */}
      <path className="gift-light" d="M30 60 L8 4 H112 L90 60 Z" fill={`url(#${lightId})`} />

      <g className="gift-body">
        <rect x="22" y="58" width="76" height="50" rx="6" fill={`url(#${bodyId})`} />
        <rect x="53" y="58" width="14" height="50" fill={RIBBON} />
      </g>

      <g className="gift-lid">
        <rect x="16" y="42" width="88" height="18" rx="5" fill={`url(#${lidId})`} />
        <rect x="53" y="42" width="14" height="18" fill={RIBBON} />
        {/* bow */}
        <path d="M60 42 C52 24 32 24 35 36 C37 44 52 44 60 42 Z" fill={RIBBON} />
        <path d="M60 42 C68 24 88 24 85 36 C83 44 68 44 60 42 Z" fill={RIBBON} />
        <circle cx="60" cy="41" r="5" fill="#d9ffc4" />
      </g>
    </svg>
  );
}
