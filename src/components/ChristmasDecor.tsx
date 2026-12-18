import React from 'react';

interface SnowFlakeConfig {
  left: string;
  size: number;
  duration: number;
  delay: number;
  drift: number;
  opacity: number;
}

const SNOWFLAKES: SnowFlakeConfig[] = [
  { left: '4%', size: 6, duration: 15, delay: -2, drift: 22, opacity: 0.72 },
  { left: '9%', size: 4, duration: 19, delay: -9, drift: -16, opacity: 0.55 },
  { left: '15%', size: 8, duration: 17, delay: -5, drift: 28, opacity: 0.65 },
  { left: '21%', size: 5, duration: 21, delay: -14, drift: -20, opacity: 0.5 },
  { left: '27%', size: 7, duration: 14, delay: -3, drift: 18, opacity: 0.68 },
  { left: '33%', size: 4, duration: 22, delay: -11, drift: 24, opacity: 0.48 },
  { left: '39%', size: 6, duration: 16, delay: -7, drift: -22, opacity: 0.62 },
  { left: '45%', size: 9, duration: 20, delay: -1, drift: 16, opacity: 0.58 },
  { left: '51%', size: 5, duration: 15, delay: -12, drift: -26, opacity: 0.65 },
  { left: '57%', size: 7, duration: 18, delay: -4, drift: 20, opacity: 0.55 },
  { left: '63%', size: 4, duration: 23, delay: -16, drift: -14, opacity: 0.46 },
  { left: '69%', size: 8, duration: 16, delay: -8, drift: 25, opacity: 0.66 },
  { left: '75%', size: 5, duration: 20, delay: -6, drift: -18, opacity: 0.54 },
  { left: '81%', size: 6, duration: 14, delay: -13, drift: 21, opacity: 0.68 },
  { left: '87%', size: 4, duration: 21, delay: -10, drift: -24, opacity: 0.5 },
  { left: '92%', size: 7, duration: 17, delay: -2, drift: 15, opacity: 0.62 },
  { left: '96%', size: 5, duration: 19, delay: -15, drift: -19, opacity: 0.52 },
  { left: '12%', size: 5, duration: 24, delay: -17, drift: 19, opacity: 0.42 },
  { left: '48%', size: 6, duration: 22, delay: -19, drift: -15, opacity: 0.44 },
  { left: '78%', size: 6, duration: 25, delay: -18, drift: 17, opacity: 0.45 },
];

export const SnowfallOverlay: React.FC<{
  surface?: 'light' | 'dark';
  density?: 'normal' | 'subtle';
}> = ({ surface = 'light', density = 'normal' }) => {
  const flakes = density === 'subtle' ? SNOWFLAKES.slice(0, 12) : SNOWFLAKES;
  const colorClass = surface === 'dark' ? 'text-white/80' : 'text-sky-300/80';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30 overflow-hidden"
    >
      {flakes.map((flake, idx) => (
        <span
          key={idx}
          className={`absolute top-0 rounded-full bg-current ${colorClass}`}
          style={
            {
              left: flake.left,
              width: `${flake.size}px`,
              height: `${flake.size}px`,
              opacity: surface === 'dark' ? flake.opacity * 0.72 : flake.opacity * 0.62,
              boxShadow:
                surface === 'dark'
                  ? '0 0 8px rgba(255, 255, 255, 0.45)'
                  : '0 0 4px rgba(148, 163, 184, 0.25)',
              animation: `cadence-snow-fall ${flake.duration}s linear ${flake.delay}s infinite`,
              '--snow-drift': `${flake.drift}px`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
};

export const SantaHatIcon: React.FC<{ className?: string }> = ({
  className = 'w-6 h-5',
}) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 36 28"
    fill="none"
    className={className}
  >
    <path
      d="M5 20C6 10 13 4 21 5C26 5.6 29.8 9.2 31.5 14C29 12.2 26.8 11.4 24.4 11.5C21 11.6 20 15 19 20H5Z"
      fill="#DC2626"
    />
    <path
      d="M9 17.5C10.5 10.5 15.2 6.8 20.5 7.2"
      stroke="#FCA5A5"
      strokeWidth="1.2"
      strokeLinecap="round"
      opacity="0.6"
    />
    <rect
      x="3"
      y="18.2"
      width="18.5"
      height="4.8"
      rx="2.4"
      fill="#F8FAFC"
      stroke="#CBD5E1"
      strokeWidth="0.9"
    />
    <circle
      cx="31.5"
      cy="15.8"
      r="3"
      fill="#F8FAFC"
      stroke="#CBD5E1"
      strokeWidth="0.9"
    />
  </svg>
);

export const HollySprigIcon: React.FC<{ className?: string }> = ({
  className = 'w-5 h-4',
}) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 28 20"
    fill="none"
    className={className}
  >
    <path
      d="M13 11C9 11 5.5 10 2.5 6.5C5.2 6.2 6.8 5.2 8.2 3.2C10.5 5 12.2 7 13 11Z"
      fill="#15803D"
    />
    <path
      d="M15 11C19 11 22.5 10 25.5 6.5C22.8 6.2 21.2 5.2 19.8 3.2C17.5 5 15.8 7 15 11Z"
      fill="#16A34A"
    />
    <circle cx="14" cy="11.2" r="2.3" fill="#DC2626" />
    <circle cx="11.8" cy="14" r="2" fill="#B91C1C" />
    <circle cx="16.2" cy="14" r="2" fill="#DC2626" />
    <circle cx="13.4" cy="10.5" r="0.6" fill="#FCA5A5" />
    <circle cx="15.6" cy="13.3" r="0.5" fill="#FCA5A5" />
  </svg>
);

const GARLAND_BULBS = [
  { x: 32, y: 11, color: '#DC2626', delay: '0s' },
  { x: 96, y: 14, color: '#F59E0B', delay: '0.7s' },
  { x: 160, y: 10, color: '#16A34A', delay: '1.4s' },
  { x: 224, y: 14, color: '#DC2626', delay: '0.3s' },
  { x: 288, y: 10, color: '#F59E0B', delay: '1.1s' },
  { x: 352, y: 14, color: '#16A34A', delay: '1.8s' },
  { x: 416, y: 10, color: '#DC2626', delay: '0.5s' },
  { x: 480, y: 14, color: '#F59E0B', delay: '1.2s' },
  { x: 544, y: 10, color: '#16A34A', delay: '0.2s' },
  { x: 608, y: 14, color: '#DC2626', delay: '1.6s' },
  { x: 672, y: 10, color: '#F59E0B', delay: '0.9s' },
  { x: 736, y: 14, color: '#16A34A', delay: '1.3s' },
  { x: 800, y: 10, color: '#DC2626', delay: '0.4s' },
  { x: 864, y: 14, color: '#F59E0B', delay: '1.5s' },
  { x: 928, y: 10, color: '#16A34A', delay: '0.6s' },
  { x: 992, y: 14, color: '#DC2626', delay: '1.7s' },
  { x: 1056, y: 10, color: '#F59E0B', delay: '0.1s' },
  { x: 1120, y: 14, color: '#16A34A', delay: '1.0s' },
  { x: 1184, y: 10, color: '#DC2626', delay: '0.8s' },
  { x: 1248, y: 14, color: '#F59E0B', delay: '1.9s' },
];

export const ChristmasLightsGarland: React.FC = () => (
  <div
    aria-hidden="true"
    className="pointer-events-none relative h-4 w-full overflow-hidden -mt-px select-none"
  >
    <svg
      viewBox="0 0 1280 20"
      preserveAspectRatio="xMidYMin slice"
      className="h-full w-full"
    >
      <path
        d="M0 3 Q64 15 128 3 T256 3 T384 3 T512 3 T640 3 T768 3 T896 3 T1024 3 T1152 3 T1280 3"
        fill="none"
        className="stroke-slate-600/45 dark:stroke-slate-400/55"
        strokeWidth="1.2"
      />
      {GARLAND_BULBS.map((bulb, i) => (
        <g key={i} transform={`translate(${bulb.x}, ${bulb.y})`}>
          <rect x="-1.5" y="-4" width="3" height="2.6" rx="0.6" className="fill-slate-700 dark:fill-slate-400" />
          <circle
            cx="0"
            cy="1.5"
            r="3"
            fill={bulb.color}
            style={{
              transformOrigin: '0px 1.5px',
              animation: `cadence-bulb-twinkle 2.8s ease-in-out ${bulb.delay} infinite`,
            }}
          />
          <circle cx="-0.8" cy="0.6" r="0.9" fill="#FFFFFF" opacity="0.7" />
        </g>
      ))}
    </svg>
  </div>
);
