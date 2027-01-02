import React, { useEffect, useState } from 'react';
import { ActiveScene } from '../lib/storage';

interface ScenePalette {
  skyTop: string;
  skyMid: string;
  skyBot: string;
  sunColor: string;
  sunOpacity: number;
  sunX: number;
  sunY: number;
  cloud: string;
  cloudOpacity: number;
  mtnFar: string;
  mtnFarShade: string;
  mtnMid: string;
  mtnMidShade: string;
  snow: string;
  hillBack: string;
  hillFront: string;
  pineDark: string;
  pineLight: string;
  cabinWall: string;
  cabinRoof: string;
  windowFill: string;
  windowGlow: number;
  lakeTop: string;
  lakeBot: string;
  ripple: string;
  reed: string;
  spark: string;
  showNightSky: boolean;
}

const PALETTES: Record<ActiveScene, ScenePalette> = {
  morning: {
    skyTop: '#F9D6C8',
    skyMid: '#DCEAF8',
    skyBot: '#CBE4F5',
    sunColor: '#FFE8B8',
    sunOpacity: 0.92,
    sunX: 300,
    sunY: 168,
    cloud: '#FFFFFF',
    cloudOpacity: 0.85,
    mtnFar: '#C7C9E6',
    mtnFarShade: '#B4B6DA',
    mtnMid: '#A8A3CF',
    mtnMidShade: '#948EC0',
    snow: '#FFF9FA',
    hillBack: '#A7CEB8',
    hillFront: '#8FBFAB',
    pineDark: '#4D7F70',
    pineLight: '#689E89',
    cabinWall: '#A66F54',
    cabinRoof: '#835443',
    windowFill: '#FFE08A',
    windowGlow: 0.55,
    lakeTop: '#CBE5F2',
    lakeBot: '#A8CEE4',
    ripple: '#FFFFFF',
    reed: '#4C7E6E',
    spark: '#FFF5CF',
    showNightSky: false,
  },
  noon: {
    skyTop: '#9CD5F8',
    skyMid: '#CBEBFC',
    skyBot: '#E8F6FE',
    sunColor: '#FFF5CF',
    sunOpacity: 0.96,
    sunX: 740,
    sunY: 96,
    cloud: '#FFFFFF',
    cloudOpacity: 0.92,
    mtnFar: '#B8D4EA',
    mtnFarShade: '#A2C2DC',
    mtnMid: '#94B0D6',
    mtnMidShade: '#7F9EC6',
    snow: '#FFFFFF',
    hillBack: '#9BD2B8',
    hillFront: '#7EC2A6',
    pineDark: '#3E7A69',
    pineLight: '#5A9B85',
    cabinWall: '#B07456',
    cabinRoof: '#8B5642',
    windowFill: '#FFF1BF',
    windowGlow: 0.25,
    lakeTop: '#BBE3F7',
    lakeBot: '#8DC6E6',
    ripple: '#FFFFFF',
    reed: '#3D7664',
    spark: '#FFFFFF',
    showNightSky: false,
  },
  afternoon: {
    skyTop: '#F3B49C',
    skyMid: '#E3C0D9',
    skyBot: '#B4C7E4',
    sunColor: '#FFD19A',
    sunOpacity: 0.94,
    sunX: 1120,
    sunY: 162,
    cloud: '#FFE8E2',
    cloudOpacity: 0.80,
    mtnFar: '#BCA6CE',
    mtnFarShade: '#A48DB8',
    mtnMid: '#8C7BA8',
    mtnMidShade: '#766494',
    snow: '#FCEFF2',
    hillBack: '#8EAFA6',
    hillFront: '#6E948F',
    pineDark: '#3A5E5E',
    pineLight: '#527B79',
    cabinWall: '#8C5846',
    cabinRoof: '#663F34',
    windowFill: '#FFD46A',
    windowGlow: 0.85,
    lakeTop: '#C4BDD9',
    lakeBot: '#8CA3C9',
    ripple: '#FFE8D8',
    reed: '#3A5A59',
    spark: '#FFE1A3',
    showNightSky: false,
  },
  night: {
    skyTop: '#12183A',
    skyMid: '#1F2A5E',
    skyBot: '#2E3B78',
    sunColor: '#FFF5D6',
    sunOpacity: 0,
    sunX: 1080,
    sunY: 108,
    cloud: '#4A5894',
    cloudOpacity: 0.26,
    mtnFar: '#3A467E',
    mtnFarShade: '#2C376B',
    mtnMid: '#2D3566',
    mtnMidShade: '#212752',
    snow: '#CBD6F4',
    hillBack: '#263B59',
    hillFront: '#1C2E4A',
    pineDark: '#16283B',
    pineLight: '#213D52',
    cabinWall: '#4F3733',
    cabinRoof: '#352424',
    windowFill: '#FFD566',
    windowGlow: 1,
    lakeTop: '#243168',
    lakeBot: '#151E46',
    ripple: '#8BB8F5',
    reed: '#121E33',
    spark: '#FFE9A3',
    showNightSky: true,
  },
};

function PineTree({
  x,
  y,
  scale = 1,
  dark,
  light,
}: {
  x: number;
  y: number;
  scale?: number;
  dark: string;
  light: string;
}) {
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      <rect x="-4" y="0" width="8" height="16" rx="2" fill={dark} opacity="0.85" />
      <polygon points="0,-54 -22,-20 22,-20" fill={dark} className="scene-transition" />
      <polygon points="0,-54 0,-20 22,-20" fill={light} opacity="0.45" className="scene-transition" />
      <polygon points="0,-74 -18,-42 18,-42" fill={dark} className="scene-transition" />
      <polygon points="0,-74 0,-42 18,-42" fill={light} opacity="0.5" className="scene-transition" />
      <polygon points="0,-90 -13,-62 13,-62" fill={dark} className="scene-transition" />
      <polygon points="0,-90 0,-62 13,-62" fill={light} opacity="0.55" className="scene-transition" />
    </g>
  );
}

const STARS = [
  { x: 110, y: 48, r: 1.6, d: '0s' },
  { x: 220, y: 86, r: 1.1, d: '0.8s' },
  { x: 380, y: 42, r: 1.8, d: '1.5s' },
  { x: 520, y: 74, r: 1.2, d: '0.4s' },
  { x: 640, y: 36, r: 1.5, d: '2.1s' },
  { x: 790, y: 58, r: 1.3, d: '1.1s' },
  { x: 910, y: 32, r: 1.7, d: '0.2s' },
  { x: 990, y: 90, r: 1.2, d: '1.8s' },
  { x: 1210, y: 44, r: 1.8, d: '0.6s' },
  { x: 1320, y: 76, r: 1.3, d: '2.3s' },
  { x: 460, y: 122, r: 1.1, d: '1.3s' },
  { x: 860, y: 112, r: 1.2, d: '0.9s' },
];

const SPARKS = [
  { x: 260, y: 330, r: 2.5, delay: '0s' },
  { x: 520, y: 315, r: 2, delay: '1.4s' },
  { x: 780, y: 342, r: 2.8, delay: '2.2s' },
  { x: 980, y: 300, r: 2.2, delay: '0.7s' },
  { x: 1160, y: 280, r: 2.6, delay: '3.0s' },
];

export function StudyLabScene({
  scene,
  goalPercent,
  mode = 'hero',
  reduceMotion = false,
}: {
  scene: ActiveScene;
  /** 0..100 — the white swan swims closer to the cozy cabin as this increases! */
  goalPercent: number;
  mode?: 'hero' | 'blurred' | 'static-blurred';
  reduceMotion?: boolean;
}) {
  const p = PALETTES[scene];
  const clamped = Math.max(0, Math.min(100, goalPercent));
  // Swan X position: 435 (clear of desktop sidebar & visible on mobile crop) -> 985 (right shore near wooden cabin!)
  const swanX = 435 + (clamped / 100) * 550;

  const [parallax, setParallax] = useState({ mx: 0, my: 0, sy: 0 });
  const isStatic = reduceMotion || mode === 'static-blurred';

  useEffect(() => {
    if (isStatic) {
      setParallax({ mx: 0, my: 0, sy: 0 });
      return;
    }
    // Skip mousemove parallax on small touch screens for silky scroll
    const isDesktop = window.matchMedia('(min-width: 1024px)').matches;
    let raf = 0;

    const onMove = (e: MouseEvent) => {
      if (!isDesktop) return;
      const nx = e.clientX / window.innerWidth - 0.5;
      const ny = e.clientY / window.innerHeight - 0.5;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => setParallax((prev) => ({ ...prev, mx: nx, my: ny })));
    };
    const onScroll = () => {
      const sy = Math.min(80, window.scrollY * 0.14);
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => setParallax((prev) => ({ ...prev, sy })));
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('scroll', onScroll);
    };
  }, [isStatic]);

  const tx = (depth: number) =>
    isStatic
      ? undefined
      : `translate3d(${(parallax.mx * depth).toFixed(1)}px, ${(parallax.my * depth * 0.5 - parallax.sy * depth * 0.08).toFixed(1)}px, 0)`;

  const isBlurred = mode === 'blurred' || mode === 'static-blurred';

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden select-none"
    >
      {/* Full-viewport layered SVG landscape (zero blur/filter when reduceMotion is on) */}
      <svg
        viewBox="0 0 1440 760"
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full scene-transition"
        style={
          isStatic
            ? undefined
            : {
                filter: isBlurred ? 'blur(12px) saturate(1.04)' : 'none',
                transform: isBlurred ? 'scale(1.05)' : 'scale(1.01)',
                transition: 'filter 0.45s ease, transform 0.45s ease',
              }
        }
      >
        <defs>
          <linearGradient id="sl-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={p.skyTop} style={{ transition: 'stop-color 1s ease' }} />
            <stop offset="55%" stopColor={p.skyMid} style={{ transition: 'stop-color 1s ease' }} />
            <stop offset="100%" stopColor={p.skyBot} style={{ transition: 'stop-color 1s ease' }} />
          </linearGradient>

          <linearGradient id="sl-lake" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={p.lakeTop} style={{ transition: 'stop-color 1s ease' }} />
            <stop offset="100%" stopColor={p.lakeBot} style={{ transition: 'stop-color 1s ease' }} />
          </linearGradient>

          <linearGradient id="sl-aurora-1" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#66E0C8" stopOpacity="0" />
            <stop offset="45%" stopColor="#7AE2D0" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#8E7CF5" stopOpacity="0" />
          </linearGradient>

          <linearGradient id="sl-aurora-2" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#7CA5FF" stopOpacity="0" />
            <stop offset="50%" stopColor="#9D8DF8" stopOpacity="0.20" />
            <stop offset="100%" stopColor="#63D4BE" stopOpacity="0" />
          </linearGradient>

          <radialGradient id="sl-window-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFE17D" stopOpacity="0.82" />
            <stop offset="100%" stopColor="#FFE17D" stopOpacity="0" />
          </radialGradient>

          <radialGradient id="sl-moon-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#E6EEFF" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#E6EEFF" stopOpacity="0" />
          </radialGradient>

          {!isStatic && (
            <filter id="sl-paper-shadow" x="-5%" y="-5%" width="110%" height="120%">
              <feDropShadow dx="0" dy="-2" stdDeviation="4" floodColor="#1E2750" floodOpacity="0.12" />
            </filter>
          )}
        </defs>

        {/* Layer 1: Sky */}
        <rect x="0" y="0" width="1440" height="760" fill="url(#sl-sky)" />

        {/* Layer 1b: Night diagonal aurora beams, stars & crescent moon */}
        <g style={{ opacity: p.showNightSky ? 1 : 0, transition: 'opacity 1s ease' }}>
          <polygon points="180,0 440,0 140,420 -80,420" fill="url(#sl-aurora-1)" />
          <polygon points="620,0 910,0 590,460 320,460" fill="url(#sl-aurora-2)" />
          <polygon points="990,0 1230,0 940,420 710,420" fill="url(#sl-aurora-1)" opacity="0.7" />
          {STARS.map((st, idx) => (
            <circle
              key={idx}
              cx={st.x}
              cy={st.y}
              r={st.r}
              fill="#FFF9E6"
              className={isStatic ? '' : 'anim-star'}
              style={{ animationDelay: st.d }}
            />
          ))}
          <g transform={`translate(${p.sunX}, ${p.sunY})`}>
            <circle cx="0" cy="0" r="64" fill="url(#sl-moon-glow)" />
            <path d="M18 -18 A26 26 0 1 0 18 22 A21 21 0 1 1 18 -18 Z" fill="#FFF7DA" />
          </g>
        </g>

        {/* Layer 1c: Day Sun */}
        <g style={{ opacity: p.sunOpacity, transition: 'opacity 1s ease' }}>
          <circle cx={p.sunX} cy={p.sunY} r="76" fill={p.sunColor} opacity="0.24" />
          <circle cx={p.sunX} cy={p.sunY} r="44" fill={p.sunColor} />
        </g>

        {/* Layer 2: Drifting paper-cut clouds */}
        <g style={{ transform: tx(6), transition: 'transform 0.25s ease-out', opacity: p.cloudOpacity }}>
          <g className={isStatic ? '' : 'anim-cloud-a'}>
            <path
              d="M170,130 h110 a18,18 0 0,0 0,-36 a24,24 0 0,0 -42,-12 a28,28 0 0,0 -50,14 a17,17 0 0,0 -18,34 z"
              fill={p.cloud}
              className="scene-transition"
            />
          </g>
          <g className={isStatic ? '' : 'anim-cloud-b'}>
            <path
              d="M910,118 h138 a20,20 0 0,0 0,-40 a28,28 0 0,0 -48,-14 a26,26 0 0,0 -58,12 a20,20 0 0,0 -32,42 z"
              fill={p.cloud}
              className="scene-transition"
            />
          </g>
        </g>

        {/* Layer 3: Far lavender mountains with snow caps */}
        <g
          filter={isStatic ? undefined : 'url(#sl-paper-shadow)'}
          style={isStatic ? undefined : { transform: tx(10), transition: 'transform 0.25s ease-out' }}
        >
          <polygon points="-40,420 210,210 420,420" fill={p.mtnFar} className="scene-transition" />
          <polygon points="210,210 420,420 240,420" fill={p.mtnFarShade} className="scene-transition" />
          <polygon points="210,210 152,260 185,268 210,250 236,272 264,255" fill={p.snow} className="scene-transition" />

          <polygon points="360,420 690,152 1040,420" fill={p.mtnFar} className="scene-transition" />
          <polygon points="690,152 1040,420 740,420" fill={p.mtnFarShade} className="scene-transition" />
          <polygon points="690,152 608,218 648,228 690,206 738,236 776,216" fill={p.snow} className="scene-transition" />

          <polygon points="940,420 1230,196 1500,420" fill={p.mtnFar} className="scene-transition" />
          <polygon points="1230,196 1500,420 1265,420" fill={p.mtnFarShade} className="scene-transition" />
          <polygon points="1230,196 1168,244 1202,256 1230,236 1266,258 1296,242" fill={p.snow} className="scene-transition" />
        </g>

        {/* Layer 4: Mid purple mountains */}
        <g
          filter={isStatic ? undefined : 'url(#sl-paper-shadow)'}
          style={isStatic ? undefined : { transform: tx(16), transition: 'transform 0.25s ease-out' }}
        >
          <polygon points="-60,430 140,268 340,430" fill={p.mtnMid} className="scene-transition" />
          <polygon points="140,268 340,430 175,430" fill={p.mtnMidShade} className="scene-transition" />

          <polygon points="280,430 520,232 760,430" fill={p.mtnMid} className="scene-transition" />
          <polygon points="520,232 760,430 555,430" fill={p.mtnMidShade} className="scene-transition" />
          <polygon points="520,232 472,272 500,280 520,266 544,282 568,270" fill={p.snow} opacity="0.9" className="scene-transition" />

          <polygon points="780,430 1015,246 1255,430" fill={p.mtnMid} className="scene-transition" />
          <polygon points="1015,246 1255,430 1045,430" fill={p.mtnMidShade} className="scene-transition" />
          <polygon points="1015,246 972,280 998,288 1015,274 1038,290 1060,278" fill={p.snow} opacity="0.88" className="scene-transition" />
        </g>

        {/* Layer 5: Rolling shore hills */}
        <g style={{ transform: tx(22), transition: 'transform 0.25s ease-out' }}>
          <path d="M-20,382 Q280,330 620,388 T1480,360 L1480,432 L-20,432 Z" fill={p.hillBack} className="scene-transition" />
          <path d="M-20,404 Q320,362 760,404 T1480,378 L1480,438 L-20,438 Z" fill={p.hillFront} className="scene-transition" />

          {/* Pine forest left & right */}
          <PineTree x={84} y={398} scale={0.78} dark={p.pineDark} light={p.pineLight} />
          <PineTree x={132} y={406} scale={1.04} dark={p.pineDark} light={p.pineLight} />
          <PineTree x={198} y={404} scale={0.68} dark={p.pineDark} light={p.pineLight} />
          <PineTree x={374} y={404} scale={0.62} dark={p.pineDark} light={p.pineLight} />
          <PineTree x={642} y={402} scale={0.56} dark={p.pineDark} light={p.pineLight} />
          <PineTree x={1028} y={398} scale={0.72} dark={p.pineDark} light={p.pineLight} />
          <PineTree x={1256} y={396} scale={0.96} dark={p.pineDark} light={p.pineLight} />
          <PineTree x={1322} y={404} scale={0.76} dark={p.pineDark} light={p.pineLight} />
          <PineTree x={1380} y={400} scale={1.08} dark={p.pineDark} light={p.pineLight} />

          {/* Cozy wooden cabin on right shore */}
          <g transform="translate(1090, 326)">
            {/* Soft warm window glow halo */}
            <circle cx="48" cy="48" r="56" fill="url(#sl-window-glow)" style={{ opacity: p.windowGlow, transition: 'opacity 1s ease' }} />
            {/* Chimney */}
            <rect x="74" y="-6" width="14" height="28" rx="2" fill={p.cabinRoof} className="scene-transition" />
            <circle cx="84" cy="-16" r="5" fill="#FFFFFF" opacity={scene === 'night' ? 0.25 : 0.48} />
            <circle cx="94" cy="-26" r="7" fill="#FFFFFF" opacity={scene === 'night' ? 0.16 : 0.30} />
            {/* Cabin body */}
            <rect x="12" y="34" width="84" height="46" rx="3" fill={p.cabinWall} className="scene-transition" />
            {/* Pitched roof with snow trim */}
            <polygon points="-2,36 54,-4 110,36" fill={p.cabinRoof} className="scene-transition" />
            <path d="M-2,36 L54,-4 L110,36" fill="none" stroke={p.snow} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" opacity="0.92" />
            {/* Door */}
            <rect x="26" y="54" width="16" height="26" rx="2" fill={p.cabinRoof} />
            {/* Glowing golden windows */}
            <rect x="52" y="46" width="16" height="16" rx="2" fill={p.windowFill} style={{ transition: 'fill 1s ease' }} />
            <rect x="72" y="46" width="14" height="16" rx="2" fill={p.windowFill} style={{ transition: 'fill 1s ease' }} />
            <line x1="60" y1="46" x2="60" y2="62" stroke={p.cabinRoof} strokeWidth="1.4" />
            <line x1="52" y1="54" x2="68" y2="54" stroke={p.cabinRoof} strokeWidth="1.4" />
            {/* Tiny wooden pier leading toward lake */}
            <rect x="-24" y="76" width="52" height="5" rx="2" fill={p.cabinRoof} />
            <rect x="-18" y="80" width="4" height="10" fill={p.cabinRoof} />
            <rect x="12" y="80" width="4" height="10" fill={p.cabinRoof} />
          </g>
        </g>

        {/* Layer 6: Calm reflective lake */}
        <rect x="0" y="408" width="1440" height="352" fill="url(#sl-lake)" />

        {/* Reflected soft mountain silhouettes on water */}
        <g opacity="0.22" style={{ transform: tx(10), transition: 'transform 0.25s ease-out' }}>
          <polygon points="360,410 690,560 1040,410" fill={p.mtnFar} />
          <polygon points="780,410 1015,525 1255,410" fill={p.mtnMid} />
        </g>

        {/* Golden reflection under cabin windows */}
        <g style={{ opacity: p.windowGlow * 0.72, transition: 'opacity 1s ease' }}>
          <ellipse cx="1152" cy="436" rx="34" ry="4" fill="#FFD970" className={isStatic ? '' : 'anim-ripple'} />
          <ellipse cx="1148" cy="454" rx="24" ry="3" fill="#FFD970" className={isStatic ? '' : 'anim-ripple'} />
          <ellipse cx="1154" cy="472" rx="14" ry="2.5" fill="#FFD970" opacity="0.7" />
        </g>

        {/* Horizontal shimmering water ripples */}
        <g opacity="0.55">
          <line x1="160" y1="444" x2="290" y2="444" stroke={p.ripple} strokeWidth="2" strokeLinecap="round" className={isStatic ? '' : 'anim-ripple'} />
          <line x1="480" y1="466" x2="640" y2="466" stroke={p.ripple} strokeWidth="2" strokeLinecap="round" className={isStatic ? '' : 'anim-ripple'} />
          <line x1="790" y1="452" x2="900" y2="452" stroke={p.ripple} strokeWidth="1.6" strokeLinecap="round" className={isStatic ? '' : 'anim-ripple'} />
          <line x1="340" y1="496" x2="510" y2="496" stroke={p.ripple} strokeWidth="1.8" strokeLinecap="round" opacity="0.6" />
        </g>

        {/* Layer 7: White swan swimming closer to the cabin according to today's goal! */}
        <g
          style={{
            transform: `translate(${swanX.toFixed(1)}px, 434px)`,
            transition: reduceMotion ? 'none' : 'transform 1.1s cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          {/* Wake trail on lake */}
          <path d="M-70,12 Q-42,10 -16,12" stroke={p.ripple} strokeWidth="2" strokeLinecap="round" opacity="0.65" />
          <path d="M-54,19 Q-32,17 -14,19" stroke={p.ripple} strokeWidth="1.5" strokeLinecap="round" opacity="0.4" />
          {/* Gentle bobbing white swan */}
          <g className={isStatic ? '' : 'swan-bob'} transform="scale(0.95) translate(-38, -42)">
            <path
              d="M18 42 C17 34 25 32 34 32 C42 32 48 35 51 39 C54 43 52 49.5 44 50 H22 C18 50 15 47 13 42.5 C16.5 43.2 18.5 42.8 18 42 Z"
              fill={scene === 'night' ? '#F5F8FF' : '#FFFFFF'}
              stroke="#2C3559"
              strokeWidth="2.1"
              strokeLinejoin="round"
            />
            <path
              d="M23 41 C24.5 34.5 32.5 31.5 39 34.5 C42 36 42.5 40 38.5 43 C34 46 25.5 46 23 41 Z"
              fill={scene === 'night' ? '#D6E2FA' : '#EAF1FB'}
              stroke="#2C3559"
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
            <path
              d="M46 42 C46.5 36.5 45.5 32 45 27.5 C44.5 22 46.5 16.5 51.5 15.5 C55.5 14.7 59 17.2 59.2 21 C59.3 23.6 57.6 25.2 55 25.4 C52.2 25.6 51.2 26.8 51.5 29.8 C52 34 52.8 39 51 44"
              fill={scene === 'night' ? '#F5F8FF' : '#FFFFFF'}
              stroke="#2C3559"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M58.8 20.4 L65.5 22.8 C64.2 24.4 61 24.8 58.2 23.9 Z"
              fill="#E6A03A"
              stroke="#2C3559"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            <circle cx="55.6" cy="20.1" r="1.4" fill="#2C3559" />
          </g>
        </g>

        {/* Layer 8: Soft floating glow specks / fireflies */}
        {!isStatic && (
          <g>
            {SPARKS.map((sp, i) => (
              <circle
                key={i}
                cx={sp.x}
                cy={sp.y}
                r={sp.r}
                fill={p.spark}
                className="anim-firefly"
                style={{ animationDelay: sp.delay }}
              />
            ))}
          </g>
        )}

        {/* Layer 9: Foreground lake reeds on left and right edges */}
        <g style={isStatic ? undefined : { transform: tx(26), transition: 'transform 0.25s ease-out' }} opacity="0.88">
          <path d="M20,560 Q14,475 4,420" stroke={p.reed} strokeWidth="5" strokeLinecap="round" fill="none" className="scene-transition" />
          <path d="M48,560 Q58,480 74,432" stroke={p.reed} strokeWidth="4" strokeLinecap="round" fill="none" className="scene-transition" />
          <path d="M76,560 Q70,492 60,456" stroke={p.reed} strokeWidth="3.5" strokeLinecap="round" fill="none" className="scene-transition" />
          <ellipse cx="4" cy="416" rx="4.5" ry="12" fill="#6F5143" />

          <path d="M1388,560 Q1394,480 1408,426" stroke={p.reed} strokeWidth="5" strokeLinecap="round" fill="none" className="scene-transition" />
          <path d="M1354,560 Q1344,488 1326,442" stroke={p.reed} strokeWidth="4" strokeLinecap="round" fill="none" className="scene-transition" />
          <ellipse cx="1408" cy="422" rx="4.5" ry="12" fill="#6F5143" />
        </g>
      </svg>

      {/* Lightweight flat veil instead of expensive blur(12px) when motion/effects are off */}
      {isStatic && isBlurred && (
        <div
          className="fixed inset-0 pointer-events-none"
          style={{
            backgroundColor:
              scene === 'night' ? 'rgba(21, 28, 62, 0.56)' : 'rgba(243, 233, 230, 0.56)',
          }}
        />
      )}
    </div>
  );
}
