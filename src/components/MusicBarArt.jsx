// Static artwork of the Music_Bar: one line of equaliser bars standing on an
// invisible baseline (no line is drawn). Presentational only. The animation
// loop in MusicBar.jsx moves the bar tops directly on the DOM, so this never
// re-renders while the music plays.
import { memo, useId } from 'react';
import { VIEW_HEIGHT, VIEW_PADDING, VIEW_WIDTH, barRect } from '../logic/musicBars.js';

const PALETTE = {
  top: '#efffe6',
  base: '#68e62e',
  bottom: '#3fb516',
};

function MusicBarArt({ bars, setBarRef }) {
  const uid = useId().replace(/:/g, '');
  const gradientId = `${uid}-bar`;
  const glowId = `${uid}-glow`;
  const clipId = `${uid}-clip`;

  return (
    <svg
      viewBox={`${-VIEW_PADDING} ${-VIEW_PADDING} ${VIEW_WIDTH + 2 * VIEW_PADDING} ${VIEW_HEIGHT + 2 * VIEW_PADDING}`}
      xmlns="http://www.w3.org/2000/svg"
      focusable="false"
    >
      <defs>
        {/* userSpaceOnUse so every bar shares one light-to-dark sweep, top to baseline */}
        <linearGradient id={gradientId} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={VIEW_HEIGHT}>
          <stop offset="0" stopColor={PALETTE.top} />
          <stop offset="0.45" stopColor={PALETTE.base} />
          <stop offset="1" stopColor={PALETTE.bottom} />
        </linearGradient>
        <filter id={glowId} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="1" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        {/* Everything below the baseline is cut off, so the bars have a flat bottom. */}
        <clipPath id={clipId}>
          <rect
            x={-VIEW_PADDING}
            y={-VIEW_PADDING}
            width={VIEW_WIDTH + 2 * VIEW_PADDING}
            height={VIEW_HEIGHT + VIEW_PADDING}
          />
        </clipPath>
      </defs>

      <g clipPath={`url(#${clipId})`}>
        <g fill={`url(#${gradientId})`} filter={`url(#${glowId})`}>
          {bars.map((bar, i) => {
            const rest = barRect(bar, 0);
            return (
              <rect
                key={i}
                ref={setBarRef(i)}
                x={bar.x}
                y={rest.y}
                width={bar.width}
                height={rest.drawHeight}
                rx={bar.width / 2}
                fillOpacity={rest.opacity}
              />
            );
          })}
        </g>
      </g>
    </svg>
  );
}

export default memo(MusicBarArt);
