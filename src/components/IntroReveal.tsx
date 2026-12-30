import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { SwanMascot } from './SwanMascot';

const INTRO_SESSION_KEY = 'swan_intro_seen_v1';

/**
 * First-visit-per-session circular iris reveal (< 1.5s total).
 * Logo appears on dark #15100F backdrop, then a circular aperture opens from center
 * to reveal the Sunset Lake Glass workspace underneath. Skipped when reduceMotion is on.
 */
export function IntroReveal({ reduceMotion }: { reduceMotion: boolean }) {
  const [phase, setPhase] = useState<'logo' | 'open' | 'done'>(() => {
    if (reduceMotion) return 'done';
    try {
      return sessionStorage.getItem(INTRO_SESSION_KEY) === '1' ? 'done' : 'logo';
    } catch {
      return 'done';
    }
  });

  useEffect(() => {
    if (phase === 'done') return;
    if (reduceMotion) {
      setPhase('done');
      return;
    }

    try {
      sessionStorage.setItem(INTRO_SESSION_KEY, '1');
    } catch { /* ignore */ }

    const tOpen = window.setTimeout(() => setPhase('open'), 420);
    const tDone = window.setTimeout(() => setPhase('done'), 1320);
    return () => {
      window.clearTimeout(tOpen);
      window.clearTimeout(tDone);
    };
  }, [reduceMotion]);

  if (phase === 'done') return null;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-[100] pointer-events-none flex items-center justify-center"
    >
      {/* Dark #15100F layer punched open by an expanding SVG circular mask */}
      <svg
        className="w-full h-full absolute inset-0"
        viewBox="0 0 100 100"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <mask id="swan-iris-mask">
            <rect x="-50" y="-50" width="200" height="200" fill="white" />
            <motion.circle
              cx="50"
              cy="50"
              fill="black"
              initial={{ r: 0 }}
              animate={{ r: phase === 'open' ? 115 : 0 }}
              transition={{ duration: 0.85, ease: [0.65, 0, 0.25, 1] }}
            />
          </mask>
        </defs>
        <rect
          x="-50"
          y="-50"
          width="200"
          height="200"
          fill="#15100F"
          mask="url(#swan-iris-mask)"
        />
      </svg>

      {/* Center white swan logo fading smoothly as the iris opens */}
      <motion.div
        initial={{ opacity: 0, scale: 0.88 }}
        animate={
          phase === 'open'
            ? { opacity: 0, scale: 1.18 }
            : { opacity: 1, scale: 1 }
        }
        transition={{ duration: phase === 'open' ? 0.35 : 0.32, ease: 'easeOut' }}
        className="relative z-10 flex flex-col items-center gap-3"
      >
        <div className="w-20 h-20 rounded-full bg-white flex items-center justify-center shadow-lg">
          <SwanMascot mood="logo" size={50} />
        </div>
        <span className="text-[15px] font-medium text-[#F3E6DF] tracking-wide">
          Góc học tập của Tiểu Thiên Nga
        </span>
      </motion.div>
    </div>
  );
}
