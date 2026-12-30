import React from 'react';

export type SwanMood = 'logo' | 'idle' | 'happy' | 'encourage' | 'empty' | 'result';

/**
 * Simple, consistent line-art white swan mascot for "Hồ thiên nga lúc sớm mai".
 * Uses CSS variables so it adapts cleanly between Light Mode and Moonlit Night.
 */
export function SwanMascot({
  mood = 'idle',
  size = 64,
  className = '',
  title,
}: {
  mood?: SwanMood;
  size?: number;
  className?: string;
  title?: string;
}) {
  const isLogo = mood === 'logo';
  const isHappy = mood === 'happy';
  const isEncourage = mood === 'encourage';
  const isEmpty = mood === 'empty';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 68"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${className} ${isEmpty ? 'opacity-90' : ''}`}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      {/* Gentle lake ripples (hidden on tiny logo mark for clarity) */}
      {!isLogo && (
        <g className={isEmpty ? '' : 'swan-ripple'}>
          <path
            d="M12 52 H68"
            stroke="var(--swan-ripple)"
            strokeOpacity="0.45"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <path
            d="M20 57.5 H56"
            stroke="var(--swan-ripple)"
            strokeOpacity="0.28"
            strokeWidth="1.25"
            strokeLinecap="round"
          />
          <path
            d="M31 62 H45"
            stroke="var(--swan-ripple)"
            strokeOpacity="0.18"
            strokeWidth="1.1"
            strokeLinecap="round"
          />
        </g>
      )}

      {/* Main swan silhouette */}
      <g className={isLogo || isEmpty ? '' : 'swan-bob'}>
        {/* Body sitting gracefully on the water */}
        <path
          d="M18 42 C17 34 25 32 34 32 C42 32 48 35 51 39 C54 43 52 49.5 44 50 H22 C18 50 15 47 13 42.5 C16.5 43.2 18.5 42.8 18 42 Z"
          fill="var(--swan-body)"
          stroke="var(--swan-stroke)"
          strokeWidth={isLogo ? 3.2 : 2.1}
          strokeLinejoin="round"
        />

        {/* Tail feather hint */}
        <path
          d="M13.5 42 C14.5 39 17 37.5 19.5 38"
          stroke="var(--swan-stroke)"
          strokeWidth={isLogo ? 2.8 : 1.9}
          strokeLinecap="round"
        />

        {/* Wing — gentle flap when answer is correct */}
        <g className={isHappy ? 'swan-wing-happy' : ''}>
          <path
            d="M23 41 C24.5 34.5 32.5 31.5 39 34.5 C42 36 42.5 40 38.5 43 C34 46 25.5 46 23 41 Z"
            fill="var(--swan-wing)"
            stroke="var(--swan-stroke)"
            strokeWidth={isLogo ? 2.6 : 1.75}
            strokeLinejoin="round"
          />
          {!isLogo && (
            <path
              d="M27.5 39.5 C31 38 34.5 38.2 37.5 39.8"
              stroke="var(--swan-stroke)"
              strokeOpacity="0.4"
              strokeWidth="1.3"
              strokeLinecap="round"
            />
          )}
        </g>

        {/* Graceful S-neck, head & swan-beak gold bill — gentle tilt on encourage */}
        <g className={isEncourage ? 'swan-head-encourage' : ''}>
          <path
            d="M46 42 C46.5 36.5 45.5 32 45 27.5 C44.5 22 46.5 16.5 51.5 15.5 C55.5 14.7 59 17.2 59.2 21 C59.3 23.6 57.6 25.2 55 25.4 C52.2 25.6 51.2 26.8 51.5 29.8 C52 34 52.8 39 51 44"
            fill="var(--swan-body)"
            stroke="var(--swan-stroke)"
            strokeWidth={isLogo ? 3.2 : 2.1}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Beak in signature swan-beak gold (#E9A23B) */}
          <path
            d="M58.8 20.4 L65.5 22.8 C64.2 24.4 61 24.8 58.2 23.9 Z"
            fill="var(--beak)"
            stroke="var(--swan-stroke)"
            strokeWidth={isLogo ? 2.1 : 1.45}
            strokeLinejoin="round"
          />
          {/* Calm eye dot (closed serene arc when resting/empty) */}
          {isEmpty ? (
            <path
              d="M54.2 20.4 Q55.4 21.6 56.6 20.4"
              stroke="var(--swan-stroke)"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          ) : (
            <circle cx="55.6" cy="20.1" r={isLogo ? 1.8 : 1.35} fill="var(--swan-stroke)" />
          )}
        </g>

        {/* Small happy water drop / cheerful wing accent when right (minimal, no sparkles!) */}
        {isHappy && (
          <path
            d="M27 28 C28.5 25.5 31 24 33.5 24.5"
            stroke="var(--ok)"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        )}
      </g>
    </svg>
  );
}

/**
 * Lake shoreline progress bar: the white swan swims smoothly from left bank to right bank.
 */
export function SwanProgressTrack({
  percent,
  label,
  reduceMotion = false,
}: {
  percent: number;
  label?: string;
  reduceMotion?: boolean;
}) {
  const clamped = Math.max(0, Math.min(100, percent));

  return (
    <div className="w-full" aria-label={label ? `Tiến độ ${label}` : `Tiến độ ${Math.round(clamped)}%`}>
      <div className="relative h-11 flex items-end">
        {/* Left bank reeds */}
        <svg
          width="18"
          height="24"
          viewBox="0 0 18 24"
          fill="none"
          className="absolute left-0 bottom-[7px] pointer-events-none"
          aria-hidden="true"
        >
          <path d="M5 23 C5 15 4 9 2 4" stroke="var(--swan-reed)" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M10 23 C10 14 11 8 13 2" stroke="var(--swan-reed)" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="13" cy="2.5" r="1.4" fill="var(--beak)" fillOpacity="0.85" />
        </svg>

        {/* Right bank tiny dock/reeds */}
        <svg
          width="20"
          height="24"
          viewBox="0 0 20 24"
          fill="none"
          className="absolute right-0 bottom-[7px] pointer-events-none"
          aria-hidden="true"
        >
          <path d="M13 23 C13 15 14 9 16 4" stroke="var(--swan-reed)" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M8 23 C8 16 7 11 5 7" stroke="var(--swan-reed)" strokeWidth="1.4" strokeLinecap="round" />
        </svg>

        {/* Lake water line (full width) */}
        <div
          className="relative w-full h-[3px] rounded-full mb-2"
          style={{ backgroundColor: 'var(--bg-mist)' }}
        >
          {/* Completed swim wake */}
          <div
            className="h-full rounded-full"
            style={{
              width: `${clamped}%`,
              backgroundColor: 'var(--lake)',
              transition: reduceMotion ? 'none' : 'width 0.55s cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          />
        </div>

        {/* Swimming swan positioned strictly along the inner shoreline (never clipped) */}
        <div
          className="absolute bottom-[9px] pointer-events-none"
          style={{
            left: `calc(${clamped}% * 0.80 + 2%)`,
            transform: 'translateX(-12%)',
            transition: reduceMotion ? 'none' : 'left 0.55s cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          <SwanMascot mood="idle" size={34} />
        </div>
      </div>

      {label && (
        <div className="flex items-center justify-between text-xs text-muted mt-0.5 tabular-nums">
          <span>Bờ xuất phát</span>
          <span className="font-semibold text-primary">{label}</span>
          <span>Đích</span>
        </div>
      )}
    </div>
  );
}

/**
 * Tiny crescent moon decoration visible only in "Hồ đêm có trăng" dark mode.
 */
export function MoonCrescent({ size = 20, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M19.5 14.2 A8 8 0 1 1 9.8 4.5 A6.2 6.2 0 0 0 19.5 14.2 Z"
        fill="var(--beak)"
        fillOpacity="0.92"
      />
    </svg>
  );
}
