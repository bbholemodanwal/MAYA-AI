import { useState } from 'react';

interface MayaOrbProps {
  size?: 'xs' | 'sm' | 'lg' | 'hero';
  thinking?: boolean;
  className?: string;
}

const ROBOT_AVATAR_SRC = '/src/assets/images/maya_robot_avatar_1798032689660.jpg';
const ROBOT_HERO_SRC = '/src/assets/images/maya_robot_hero_1798032692827.jpg';

const SIZE_CLASSES: Record<NonNullable<MayaOrbProps['size']>, string> = {
  xs: 'h-7 w-7',
  sm: 'h-9 w-9',
  lg: 'h-32 w-32 sm:h-40 sm:w-40',
  hero: 'h-48 w-48 sm:h-56 sm:w-56 xl:h-64 xl:w-64',
};

export function MayaOrb({ size = 'sm', thinking = false, className = '' }: MayaOrbProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const src = size === 'hero' || size === 'lg' ? ROBOT_HERO_SRC : ROBOT_AVATAR_SRC;

  if (size === 'hero') {
    return (
      <div
        className={`relative flex shrink-0 items-center justify-center ${SIZE_CLASSES.hero} ${className}`}
        aria-hidden="true"
      >
        {/* Outer electric-blue halo rings matching the user's screenshot */}
        <div
          className={`maya-robot-halo pointer-events-none absolute -inset-10 rounded-full ${
            thinking ? 'animate-maya-think' : 'animate-maya-breathe'
          }`}
        />
        <div className="pointer-events-none absolute -inset-4 rounded-full border border-sky-400/20" />
        <div className="pointer-events-none absolute -inset-9 rounded-full border border-dashed border-blue-400/18 animate-maya-orbit" />

        <div
          className={`relative h-full w-full overflow-hidden rounded-full ${
            thinking ? 'animate-maya-think' : 'animate-maya-float'
          }`}
          style={{
            maskImage: 'radial-gradient(circle, black 58%, transparent 98%)',
            WebkitMaskImage: 'radial-gradient(circle, black 58%, transparent 98%)',
          }}
        >
          {!imgFailed ? (
            <img
              src={src}
              alt="MAYA AI robot assistant"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-full w-full scale-[1.06] object-cover object-top"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-[radial-gradient(circle_at_35%_30%,#38bdf8_0%,#1d4ed8_50%,#030712_100%)]">
              <span className="font-display text-4xl font-bold text-white">M</span>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative shrink-0 rounded-full ${SIZE_CLASSES[size]} ${className}`}
      aria-hidden="true"
    >
      {size === 'lg' && (
        <div
          className={`maya-robot-halo pointer-events-none absolute -inset-5 rounded-full ${
            thinking ? 'animate-maya-think' : 'animate-maya-breathe'
          }`}
        />
      )}

      <div
        className={`relative h-full w-full overflow-hidden rounded-full border border-sky-400/40 bg-[#040812] ${
          size === 'lg' ? 'maya-orb-glow' : 'shadow-[0_0_12px_rgba(56,189,248,0.3)]'
        } ${thinking ? 'animate-maya-think' : ''}`}
      >
        {!imgFailed ? (
          <img
            src={src}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full scale-[1.14] object-cover object-center"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-[radial-gradient(circle_at_35%_30%,#38bdf8_0%,#1d4ed8_48%,#030712_100%)]">
            <span className="font-display text-xs font-bold text-white">M</span>
          </div>
        )}
      </div>
    </div>
  );
}
