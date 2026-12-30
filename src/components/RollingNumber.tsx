import React, { useEffect, useState } from 'react';

/**
 * Smooth odometer-style rolling number inspired by the reference video.
 * Renders the target value immediately when reduceMotion is true.
 */
export function RollingNumber({
  value,
  suffix = '',
  durationMs = 520,
  reduceMotion = false,
  className = '',
}: {
  value: number;
  suffix?: string;
  durationMs?: number;
  reduceMotion?: boolean;
  className?: string;
}) {
  const [display, setDisplay] = useState<number>(reduceMotion ? value : 0);

  useEffect(() => {
    if (reduceMotion) {
      setDisplay(value);
      return;
    }
    const startVal = 0;
    const startTime = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);
      // easeOutCubic
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(startVal + (value - startVal) * eased));
      if (t < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        setDisplay(value);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, durationMs, reduceMotion]);

  return (
    <span className={`tabular-nums ${className}`}>
      {display.toLocaleString('vi-VN')}
      {suffix}
    </span>
  );
}
