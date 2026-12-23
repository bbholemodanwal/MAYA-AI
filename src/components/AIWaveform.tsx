import type { CSSProperties } from 'react';

interface AIWaveformProps {
  mode?: 'idle' | 'listening' | 'thinking' | 'speaking';
  bars?: number;
  className?: string;
}

const BAR_HEIGHT_WEIGHTS = [
  0.34, 0.56, 0.78, 0.48, 0.92, 0.65, 1, 0.72, 0.88, 0.54, 0.96, 0.62, 0.82, 0.46, 0.7, 0.38,
];

export function AIWaveform({
  mode = 'idle',
  bars = 16,
  className = '',
}: AIWaveformProps) {
  const heightPx =
    mode === 'speaking' ? 38 : mode === 'listening' ? 42 : mode === 'thinking' ? 28 : 18;
  const speedBase =
    mode === 'speaking' ? 0.72 : mode === 'listening' ? 0.58 : mode === 'thinking' ? 0.95 : 2.1;

  const barColor =
    mode === 'listening'
      ? 'from-cyan-300 via-sky-400 to-blue-500'
      : mode === 'speaking'
        ? 'from-sky-300 via-blue-400 to-indigo-500'
        : mode === 'thinking'
          ? 'from-blue-300 via-sky-400 to-blue-600'
          : 'from-sky-400/70 via-blue-500/70 to-blue-600/60';

  return (
    <div
      className={`flex items-center justify-center gap-1 ${className}`}
      style={{ height: `${heightPx}px` } as CSSProperties}
      aria-hidden="true"
    >
      {Array.from({ length: bars }).map((_, idx) => {
        const weight = BAR_HEIGHT_WEIGHTS[idx % BAR_HEIGHT_WEIGHTS.length];
        const delay = (idx * 0.08).toFixed(2);
        const dur = (speedBase + (idx % 4) * 0.14).toFixed(2);
        return (
          <span
            key={idx}
            className={`maya-wave-bar w-1 rounded-full bg-gradient-to-t ${barColor}`}
            style={
              {
                height: `${Math.round(heightPx * weight)}px`,
                '--wave-delay': `${delay}s`,
                '--wave-dur': `${dur}s`,
              } as CSSProperties
            }
          />
        );
      })}
    </div>
  );
}
