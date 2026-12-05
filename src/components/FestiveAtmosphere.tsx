import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActiveThemeId, AnimationIntensity, DynamicThemeId, Language } from '../types/calendar';
import { parseIsoDate } from '../utils/calendars';
import { DYNAMIC_THEME_CATALOG } from '../utils/themes';

interface FestiveAtmosphereProps {
  activeTheme: ActiveThemeId;
  blendedTheme?: DynamicThemeId | null;
  todayIso: string;
  focusMode: boolean;
  isDark: boolean;
  language: Language;
  animationIntensity?: AnimationIntensity;
}

type ParticleKind =
  | 'snow'
  | 'newyear'
  | 'ruby'
  | 'petal'
  | 'ember'
  | 'leaf'
  | 'sparkle'
  | 'heart'
  | 'mote'
  | 'confetti';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  angle: number;
  spin: number;
  wobblePhase: number;
  wobbleSpeed: number;
  color: string;
  strokeColor?: string;
  isStarCrystal?: boolean;
  kind: ParticleKind;
}

function isDynamicTheme(theme: ActiveThemeId): theme is DynamicThemeId {
  return theme in DYNAMIC_THEME_CATALOG;
}

function getParticleSpec(
  theme: DynamicThemeId,
  todayIso: string,
  isDark: boolean
): { kind: ParticleKind; count: number } {
  const g = parseIsoDate(todayIso);
  const isNewYearPeak = (g.gm === 12 && g.gd >= 30) || (g.gm === 1 && g.gd <= 3);

  switch (theme) {
    case 'holiday-season':
      return { kind: isNewYearPeak ? 'newyear' : 'snow', count: isDark ? 64 : 58 };
    case 'new-year':
      return { kind: 'newyear', count: isDark ? 56 : 48 };
    case 'yalda':
      return { kind: 'ruby', count: 44 };
    case 'nowruz':
      return { kind: 'petal', count: 38 };
    case 'chaharshanbe-suri':
      return { kind: 'ember', count: 46 };
    case 'autumn-fest':
      return { kind: 'leaf', count: 30 };
    case 'eid-celebration':
      return { kind: 'sparkle', count: 36 };
    case 'love-day':
      return { kind: 'heart', count: 30 };
    case 'iran-celebration':
      return { kind: 'confetti', count: 30 };
    case 'world-cup':
      return { kind: 'confetti', count: 44 };
    case 'olympics':
      return { kind: 'sparkle', count: 42 };
    case 'winter-olympics':
      return { kind: 'snow', count: isDark ? 60 : 54 };
    case 'mourning-ashura':
      return { kind: 'mote', count: 20 };
  }
}

function pickColorForKind(kind: ParticleKind, isDark: boolean): { fill: string; stroke?: string } {
  switch (kind) {
    case 'snow':
      return isDark
        ? { fill: '#FFFFFF', stroke: 'rgba(186, 230, 253, 0.7)' }
        : { fill: '#FFFFFF', stroke: 'rgba(59, 130, 246, 0.42)' };
    case 'newyear': {
      const palette = isDark
        ? ['#FFFFFF', '#FDE047', '#F87171', '#34D399', '#60A5FA']
        : ['#FFFFFF', '#EAB308', '#DC2626', '#16A34A', '#2563EB'];
      const chosen = palette[Math.floor(Math.random() * palette.length)];
      return {
        fill: chosen,
        stroke: chosen === '#FFFFFF' && !isDark ? 'rgba(59, 130, 246, 0.35)' : undefined,
      };
    }
    case 'ruby': {
      const palette = ['#FB7185', '#F43F5E', '#FDA4AF', '#FDE68A', '#FFF1F2'];
      return { fill: palette[Math.floor(Math.random() * palette.length)] };
    }
    case 'petal': {
      const palette = ['#F9A8D4', '#FBCFE8', '#FCE7F3', '#F472B6', '#FFFFFF'];
      return { fill: palette[Math.floor(Math.random() * palette.length)], stroke: 'rgba(219, 39, 119, 0.18)' };
    }
    case 'ember': {
      const palette = ['#FB923C', '#FBBF24', '#F97316', '#EF4444', '#FDE047'];
      return { fill: palette[Math.floor(Math.random() * palette.length)] };
    }
    case 'leaf': {
      const palette = ['#EA580C', '#D97706', '#DC2626', '#F59E0B', '#B45309'];
      return { fill: palette[Math.floor(Math.random() * palette.length)] };
    }
    case 'sparkle': {
      const palette = ['#10B981', '#F59E0B', '#34D399', '#FBBF24'];
      return { fill: palette[Math.floor(Math.random() * palette.length)] };
    }
    case 'heart': {
      const palette = ['#EC4899', '#F43F5E', '#FB7185', '#F472B6'];
      return { fill: palette[Math.floor(Math.random() * palette.length)] };
    }
    case 'confetti': {
      const palette = ['#2563EB', '#F59E0B', '#10B981', '#E11D48'];
      return { fill: palette[Math.floor(Math.random() * palette.length)] };
    }
    case 'mote':
    default: {
      const palette = ['#CBD5E1', '#FCD34D', '#94A3B8'];
      return { fill: palette[Math.floor(Math.random() * palette.length)] };
    }
  }
}

function createParticle(
  width: number,
  height: number,
  kind: ParticleKind,
  isDark: boolean,
  randomY = true
): Particle {
  const { fill, stroke } = pickColorForKind(kind, isDark);
  const upward = kind === 'ember' || kind === 'mote';
  const y = randomY
    ? Math.random() * height
    : upward
    ? height + 16
    : -16;

  let size = 3;
  let vy = 0.6;
  let vx = 0;
  let alpha = 0.7;

  switch (kind) {
    case 'snow':
      size = 2.0 + Math.random() * 3.4;
      vy = 0.45 + Math.random() * 0.9;
      vx = (Math.random() - 0.5) * 0.35;
      alpha = isDark ? 0.55 + Math.random() * 0.4 : 0.72 + Math.random() * 0.25;
      break;
    case 'newyear':
      size = 2.4 + Math.random() * 3.4;
      vy = 0.5 + Math.random() * 0.95;
      vx = (Math.random() - 0.5) * 0.45;
      alpha = 0.65 + Math.random() * 0.32;
      break;
    case 'ruby':
      size = 2.2 + Math.random() * 3.2;
      vy = 0.35 + Math.random() * 0.65;
      vx = (Math.random() - 0.5) * 0.3;
      alpha = 0.48 + Math.random() * 0.4;
      break;
    case 'petal':
      size = 4.2 + Math.random() * 4.5;
      vy = 0.5 + Math.random() * 0.75;
      vx = 0.25 + Math.random() * 0.55;
      alpha = 0.65 + Math.random() * 0.3;
      break;
    case 'ember':
      size = 1.6 + Math.random() * 2.8;
      vy = -(0.55 + Math.random() * 0.95);
      vx = (Math.random() - 0.5) * 0.55;
      alpha = 0.5 + Math.random() * 0.45;
      break;
    case 'leaf':
      size = 5.5 + Math.random() * 5.0;
      vy = 0.6 + Math.random() * 0.85;
      vx = (Math.random() - 0.2) * 0.65;
      alpha = 0.6 + Math.random() * 0.32;
      break;
    case 'sparkle':
      size = 2.8 + Math.random() * 3.6;
      vy = 0.25 + Math.random() * 0.45;
      vx = (Math.random() - 0.5) * 0.25;
      alpha = 0.45 + Math.random() * 0.42;
      break;
    case 'heart':
      size = 4.5 + Math.random() * 4.2;
      vy = 0.42 + Math.random() * 0.65;
      vx = (Math.random() - 0.5) * 0.35;
      alpha = 0.45 + Math.random() * 0.35;
      break;
    case 'confetti':
      size = 3.2 + Math.random() * 3.2;
      vy = 0.4 + Math.random() * 0.7;
      vx = (Math.random() - 0.5) * 0.4;
      alpha = 0.45 + Math.random() * 0.35;
      break;
    case 'mote':
      size = 1.5 + Math.random() * 2.2;
      vy = -(0.18 + Math.random() * 0.32);
      vx = (Math.random() - 0.5) * 0.16;
      alpha = 0.18 + Math.random() * 0.24;
      break;
  }

  return {
    x: Math.random() * width,
    y,
    vx,
    vy,
    size,
    alpha,
    angle: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 0.035,
    wobblePhase: Math.random() * Math.PI * 2,
    wobbleSpeed: 0.015 + Math.random() * 0.025,
    color: fill,
    strokeColor: stroke,
    isStarCrystal: (kind === 'snow' || kind === 'newyear') && Math.random() < 0.28,
    kind,
  };
}

function drawParticle(ctx: CanvasRenderingContext2D, p: Particle, kind: ParticleKind) {
  ctx.save();
  ctx.globalAlpha = p.alpha;
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);

  if (kind === 'snow' || (kind === 'newyear' && p.color === '#FFFFFF')) {
    if (p.isStarCrystal && p.size >= 3.0) {
      ctx.strokeStyle = p.strokeColor || p.color;
      ctx.lineWidth = 1.1;
      for (let i = 0; i < 3; i += 1) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 3);
        ctx.beginPath();
        ctx.moveTo(-p.size, 0);
        ctx.lineTo(p.size, 0);
        ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(0, 0, p.size * 0.32, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(0, 0, p.size, 0, Math.PI * 2);
      ctx.fill();
      if (p.strokeColor) {
        ctx.strokeStyle = p.strokeColor;
        ctx.lineWidth = 0.85;
        ctx.stroke();
      }
    }
  } else if (kind === 'petal') {
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.size, p.size * 0.56, 0, 0, Math.PI * 2);
    ctx.fill();
    if (p.strokeColor) {
      ctx.strokeStyle = p.strokeColor;
      ctx.lineWidth = 0.6;
      ctx.stroke();
    }
  } else if (kind === 'leaf') {
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.moveTo(0, -p.size);
    ctx.quadraticCurveTo(p.size * 0.85, -p.size * 0.2, 0, p.size);
    ctx.quadraticCurveTo(-p.size * 0.85, -p.size * 0.2, 0, -p.size);
    ctx.fill();
  } else if (kind === 'heart') {
    const s = p.size * 0.62;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.moveTo(0, s * 0.45);
    ctx.bezierCurveTo(s * 0.9, -s * 0.55, s * 1.45, s * 0.55, 0, s * 1.45);
    ctx.bezierCurveTo(-s * 1.45, s * 0.55, -s * 0.9, -s * 0.55, 0, s * 0.45);
    ctx.fill();
  } else if (kind === 'sparkle' || kind === 'newyear') {
    const s = p.size * 1.15;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.quadraticCurveTo(s * 0.2, -s * 0.2, s, 0);
    ctx.quadraticCurveTo(s * 0.2, s * 0.2, 0, s);
    ctx.quadraticCurveTo(-s * 0.2, s * 0.2, -s, 0);
    ctx.quadraticCurveTo(-s * 0.2, -s * 0.2, 0, -s);
    ctx.fill();
  } else if (kind === 'confetti') {
    ctx.fillStyle = p.color;
    ctx.fillRect(-p.size * 0.6, -p.size * 0.35, p.size * 1.2, p.size * 0.7);
  } else if (kind === 'ember' || kind === 'mote') {
    ctx.shadowColor = p.color;
    ctx.shadowBlur = kind === 'ember' ? 9 : 5;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(0, 0, p.size, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // ruby
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(0, 0, p.size, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

const FestiveGarlandBar: React.FC<{
  theme: DynamicThemeId;
  blendedTheme?: DynamicThemeId | null;
  isDark: boolean;
}> = ({ theme, blendedTheme, isDark }) => {
  if (theme === 'mourning-ashura') return null;

  const palettes: Record<Exclude<DynamicThemeId, 'mourning-ashura'>, string[]> = {
    'holiday-season': ['#EF4444', '#FBBF24', '#16A34A', '#38BDF8'],
    'new-year': ['#F59E0B', '#FDE047', '#38BDF8', '#EF4444'],
    yalda: ['#F43F5E', '#FBBF24', '#E11D48', '#FB7185'],
    nowruz: ['#F472B6', '#10B981', '#FBCFE8', '#38BDF8'],
    'chaharshanbe-suri': ['#F97316', '#FBBF24', '#EF4444', '#FDE047'],
    'eid-celebration': ['#10B981', '#F59E0B', '#34D399', '#FBBF24'],
    'iran-celebration': ['#2563EB', '#F59E0B', '#10B981', '#60A5FA'],
    'love-day': ['#EC4899', '#FB7185', '#F43F5E', '#F9A8D4'],
    'autumn-fest': ['#EA580C', '#F59E0B', '#DC2626', '#FBBF24'],
    'world-cup': ['#16A34A', '#FACC15', '#38BDF8', '#22C55E'],
    olympics: ['#0284C7', '#EAB308', '#16A34A', '#EF4444'],
    'winter-olympics': ['#38BDF8', '#7DD3FC', '#0284C7', '#E0F2FE'],
  };

  const primaryPalette = palettes[theme];
  const secondaryPalette =
    blendedTheme && blendedTheme !== 'mourning-ashura' ? palettes[blendedTheme] : null;
  const colors = secondaryPalette
    ? primaryPalette.flatMap((c, idx) => [c, secondaryPalette[idx % secondaryPalette.length]])
    : primaryPalette;
  const wireStroke = isDark ? 'rgba(226, 232, 240, 0.28)' : 'rgba(30, 41, 59, 0.25)';

  // Build 18 evenly spaced scalloped lights across 1200px width
  const bulbCount = 18;
  const bulbs = Array.from({ length: bulbCount }, (_, i) => {
    const x = 34 + i * 66.5;
    // gentle parabolic droop between anchor points
    const phase = (i % 3) / 3;
    const y = phase === 0 ? 7 : phase === 1 ? 15 : 13;
    const color = colors[i % colors.length];
    return { x, y, color, even: i % 2 === 0, idx: i };
  });

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed top-[53px] inset-x-0 z-20 overflow-hidden select-none"
    >
      <svg
        viewBox="0 0 1200 38"
        preserveAspectRatio="xMidYMin slice"
        className="w-full h-9 sm:h-10 opacity-95"
      >
        <defs>
          <filter id="hengamBulbGlow" x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="2.6" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Repeating festive garland wire */}
        <path
          d="M0 3 Q 100 22, 200 4 Q 300 22, 400 4 Q 500 22, 600 4 Q 700 22, 800 4 Q 900 22, 1000 4 Q 1100 22, 1200 3"
          fill="none"
          stroke={wireStroke}
          strokeWidth="1.6"
        />

        {/* Holly/leaf accents on Holiday Season & Nowruz */}
        {theme === 'holiday-season' &&
          [200, 400, 600, 800, 1000].map((cx) => (
            <g key={cx} transform={`translate(${cx}, 6)`}>
              <ellipse cx="-6" cy="0" rx="6" ry="3" fill="#15803D" transform="rotate(-20)" />
              <ellipse cx="6" cy="0" rx="6" ry="3" fill="#16A34A" transform="rotate(20)" />
              <circle cx="0" cy="1" r="2.3" fill="#DC2626" />
            </g>
          ))}

        {/* Twinkling Bulbs / Blossoms */}
        {bulbs.map((b) => (
          <g key={b.idx} transform={`translate(${b.x}, ${b.y})`}>
            <g className={`hengam-bulb-inner ${b.even ? 'hengam-twinkle-a' : 'hengam-twinkle-b'}`}>
              <rect x="-2" y="-3.5" width="4" height="3.5" rx="1" fill="#475569" />
              <circle cx="0" cy="5.5" r="7.5" fill={b.color} opacity="0.22" />
              {(theme === 'love-day' || (blendedTheme === 'love-day' && b.even)) ? (
                <path
                  d="M0 3 C2.8 -0.5, 6 2.8, 0 8.5 C-6 2.8, -2.8 -0.5, 0 3 Z"
                  fill={b.color}
                  filter="url(#hengamBulbGlow)"
                />
              ) : (
                <ellipse
                  cx="0"
                  cy="4.8"
                  rx="3.6"
                  ry="5"
                  fill={b.color}
                  filter="url(#hengamBulbGlow)"
                />
              )}
              <circle cx="-1" cy="3" r="1" fill="#FFFFFF" opacity="0.7" />
            </g>
          </g>
        ))}
      </svg>
    </div>
  );
};

const SantaSleighSkyScene: React.FC<{ isDark: boolean }> = ({ isDark }) => (
  <div
    aria-hidden="true"
    className="pointer-events-none fixed top-[74px] inset-x-0 z-20 overflow-hidden select-none"
  >
    <div className="hengam-sleigh-run inline-block">
      <svg
        width="230"
        height="64"
        viewBox="0 0 230 64"
        fill="none"
        className={isDark ? 'opacity-90' : 'opacity-80'}
      >
        {/* Golden stardust trail */}
        <circle cx="195" cy="30" r="1.8" fill="#FBBF24" opacity="0.75" />
        <circle cx="207" cy="24" r="1.4" fill="#FDE047" opacity="0.6" />
        <circle cx="218" cy="33" r="1.2" fill="#93C5FD" opacity="0.6" />

        {/* Harness Reins */}
        <path
          d="M36 33 L 122 36 M 78 33 L 122 36"
          stroke="#D97706"
          strokeWidth="1.2"
          strokeLinecap="round"
        />

        {/* Lead Reindeer (Rudolph!) */}
        <g transform="translate(8, 16)">
          {/* Antlers */}
          <path d="M10 10 L 7 2 M 7 6 L 4 4 M 13 10 L 14 2 M 14 5 L 17 3" stroke="#78350F" strokeWidth="1.4" strokeLinecap="round" />
          {/* Body */}
          <ellipse cx="22" cy="19" rx="10" ry="5.5" fill="#92400E" />
          {/* Legs */}
          <path d="M15 23 L 10 31 M 19 24 L 17 32 M 26 23 L 31 30 M 29 22 L 34 27" stroke="#78350F" strokeWidth="1.8" strokeLinecap="round" />
          {/* Head */}
          <circle cx="10" cy="13" r="4.5" fill="#92400E" />
          {/* Glowing Red Rudolph Nose */}
          <circle cx="5.2" cy="13.5" r="2.2" fill="#EF4444" />
          <circle cx="5.2" cy="13.5" r="4.5" fill="#EF4444" opacity="0.28" />
          {/* Golden Bell Collar */}
          <circle cx="13" cy="17" r="1.6" fill="#FBBF24" />
        </g>

        {/* Second Reindeer */}
        <g transform="translate(54, 18)">
          <path d="M10 10 L 7 3 M 13 10 L 15 3" stroke="#78350F" strokeWidth="1.3" strokeLinecap="round" />
          <ellipse cx="21" cy="19" rx="9.5" ry="5" fill="#78350F" />
          <path d="M14 23 L 10 30 M 18 23 L 16 31 M 26 23 L 30 29" stroke="#78350F" strokeWidth="1.7" strokeLinecap="round" />
          <circle cx="10" cy="13" r="4.2" fill="#78350F" />
          <circle cx="13" cy="17" r="1.5" fill="#FBBF24" />
        </g>

        {/* Sleigh + Santa + Gift Bag */}
        <g transform="translate(116, 12)">
          {/* Gift Sack */}
          <circle cx="52" cy="21" r="9" fill="#15803D" />
          <rect x="44" y="13" width="6" height="6" rx="1" fill="#3B82F6" transform="rotate(-12 44 13)" />
          <rect x="53" y="11" width="6" height="6" rx="1" fill="#F59E0B" transform="rotate(14 53 11)" />

          {/* Santa Torso & Hat */}
          <circle cx="34" cy="20" r="8" fill="#DC2626" />
          <circle cx="33" cy="12" r="5" fill="#FDE68A" />
          {/* Beard */}
          <path d="M29 14 Q 33 21, 37 14 Z" fill="#FFFFFF" />
          {/* Santa Hat */}
          <path d="M28 10 L 34 3 L 41 10 Z" fill="#DC2626" />
          <rect x="27" y="9" width="13" height="3" rx="1.5" fill="#FFFFFF" />
          <circle cx="35" cy="3" r="2" fill="#FFFFFF" />

          {/* Sleigh Body */}
          <path
            d="M10 25 Q 14 38, 30 38 L 62 38 Q 68 38, 66 24 L 46 24 Q 42 30, 32 30 L 18 30 Q 13 24, 10 25 Z"
            fill="#B91C1C"
            stroke="#FBBF24"
            strokeWidth="1.5"
          />
          {/* Sleigh Runners */}
          <path
            d="M4 37 Q 8 44, 18 44 L 64 44 Q 70 44, 72 40"
            stroke="#F59E0B"
            strokeWidth="2.4"
            strokeLinecap="round"
            fill="none"
          />
          <path d="M22 38 L 22 44 M 52 38 L 52 44" stroke="#F59E0B" strokeWidth="2" />
        </g>
      </svg>
    </div>
  </div>
);

const SpringSwallowSkyScene: React.FC = () => (
  <div
    aria-hidden="true"
    className="pointer-events-none fixed top-[78px] inset-x-0 z-20 overflow-hidden select-none"
  >
    <div className="hengam-swallow-run inline-block">
      <svg width="120" height="44" viewBox="0 0 120 44" fill="none" className="opacity-75">
        <path
          d="M16 24 Q 28 12, 42 20 Q 52 10, 62 18 Q 48 23, 38 26 L 20 30 Z"
          fill="#0F766E"
        />
        <path
          d="M68 15 Q 78 6, 88 12 Q 96 4, 104 11 Q 93 15, 85 18 L 72 20 Z"
          fill="#14B8A6"
        />
      </svg>
    </div>
  </div>
);

const SportsSkyScene: React.FC<{ theme: 'world-cup' | 'olympics' | 'winter-olympics' }> = ({
  theme,
}) => (
  <div
    aria-hidden="true"
    className="pointer-events-none fixed top-[76px] inset-x-0 z-20 overflow-hidden select-none"
  >
    <div className="hengam-swallow-run inline-block">
      {theme === 'world-cup' && (
        <svg width="110" height="44" viewBox="0 0 110 44" fill="none" className="opacity-85">
          <path d="M8 24 L 46 24 M 18 18 L 44 18 M 22 30 L 44 30" stroke="#FACC15" strokeWidth="1.8" strokeLinecap="round" strokeDasharray="4 4" />
          <circle cx="66" cy="22" r="13" fill="#FFFFFF" stroke="#15803D" strokeWidth="2" />
          <polygon points="66,15 71,18.8 69,24.6 63,24.6 61,18.8" fill="#0F172A" />
          <path d="M66 9V15M78 18L71 18.8M74 32L69 24.6M58 32L63 24.6M54 18L61 18.8" stroke="#0F172A" strokeWidth="1.5" />
        </svg>
      )}
      {theme === 'olympics' && (
        <svg width="128" height="46" viewBox="0 0 128 46" fill="none" className="opacity-85">
          <circle cx="24" cy="22" r="2" fill="#FBBF24" opacity="0.7" />
          <circle cx="36" cy="18" r="1.6" fill="#38BDF8" opacity="0.7" />
          <g transform="translate(46, 10)" className="text-[var(--text-primary)]">
            <circle cx="10" cy="10" r="6" stroke="#0284C7" strokeWidth="2" />
            <circle cx="23" cy="10" r="6" stroke="currentColor" strokeWidth="2" />
            <circle cx="36" cy="10" r="6" stroke="#DC2626" strokeWidth="2" />
            <circle cx="16.5" cy="16" r="6" stroke="#EAB308" strokeWidth="2" />
            <circle cx="29.5" cy="16" r="6" stroke="#16A34A" strokeWidth="2" />
          </g>
        </svg>
      )}
      {theme === 'winter-olympics' && (
        <svg width="128" height="46" viewBox="0 0 128 46" fill="none" className="opacity-85">
          <circle cx="24" cy="22" r="2" fill="#7DD3FC" opacity="0.8" />
          <g transform="translate(44, 10)">
            <circle cx="10" cy="10" r="6" stroke="#0284C7" strokeWidth="2" />
            <circle cx="23" cy="10" r="6" stroke="#38BDF8" strokeWidth="2" />
            <circle cx="36" cy="10" r="6" stroke="#DC2626" strokeWidth="2" />
            <circle cx="16.5" cy="16" r="6" stroke="#EAB308" strokeWidth="2" />
            <circle cx="29.5" cy="16" r="6" stroke="#16A34A" strokeWidth="2" />
          </g>
        </svg>
      )}
    </div>
  </div>
);

const CornerDecorMascot: React.FC<{
  theme: DynamicThemeId;
  todayIso: string;
  language: Language;
  oppositeSide?: boolean;
}> = ({ theme, todayIso, language, oppositeSide = false }) => {
  const sideClass = oppositeSide
    ? language === 'fa'
      ? 'left-4 scale-90 opacity-75'
      : 'right-4 scale-90 opacity-75'
    : language === 'fa'
    ? 'right-4 opacity-90'
    : 'left-4 opacity-90';
  const g = parseIsoDate(todayIso);
  const isNewYearPeak = (g.gm === 12 && g.gd >= 30) || (g.gm === 1 && g.gd <= 3);

  const renderScene = () => {
    switch (theme) {
      case 'new-year':
        return (
          <svg width="110" height="96" viewBox="0 0 110 96" fill="none">
            <ellipse cx="55" cy="88" rx="44" ry="6.5" fill="#F59E0B" opacity="0.18" />
            {/* Radiant Midnight Clock */}
            <g transform="translate(14, 24)">
              <circle cx="24" cy="28" r="21" fill="#1E1B4B" stroke="#F59E0B" strokeWidth="2.4" />
              <circle cx="24" cy="28" r="16" stroke="#FDE047" strokeWidth="1" strokeDasharray="2 3" />
              <path d="M24 28 V16 M24 28 L31 24" stroke="#FEF3C7" strokeWidth="2.2" strokeLinecap="round" />
              <circle cx="24" cy="28" r="2.2" fill="#F59E0B" />
            </g>
            {/* Golden Fireworks Burst */}
            <g transform="translate(56, 12)">
              <path d="M24 4 V14 M24 34 V44 M4 24 H14 M34 24 H44 M10 10 L17 17 M31 31 L38 38 M38 10 L31 17 M17 31 L10 38" stroke="#F59E0B" strokeWidth="2.2" strokeLinecap="round" />
              <circle cx="24" cy="24" r="4.5" fill="#EF4444" />
              <circle cx="14" cy="8" r="2" fill="#38BDF8" />
              <circle cx="40" cy="14" r="2" fill="#FDE047" />
              <circle cx="12" cy="40" r="1.8" fill="#10B981" />
            </g>
          </svg>
        );

      case 'holiday-season':
        return (
          <svg width="118" height="106" viewBox="0 0 118 106" fill="none">
            {/* Soft snow ground mound */}
            <ellipse cx="59" cy="96" rx="52" ry="8" fill="#E0F2FE" opacity="0.8" />

            {/* Cozy Decorated Christmas Tree */}
            <g transform="translate(58, 12)">
              <rect x="20" y="70" width="8" height="12" rx="1.5" fill="#78350F" />
              <polygon points="24,14 4,46 44,46" fill="#15803D" />
              <polygon points="24,28 0,62 48,62" fill="#166534" />
              <polygon points="24,42 -3,74 51,74" fill="#14532D" />
              {/* Star Topper */}
              <polygon
                points="24,3 26.5,9.5 33,10 28,14 29.5,20.5 24,17 18.5,20.5 20,14 15,10 21.5,9.5"
                fill="#FBBF24"
              />
              {/* Tree Ornaments */}
              <circle cx="17" cy="39" r="3" fill="#EF4444" />
              <circle cx="30" cy="43" r="2.8" fill="#FBBF24" />
              <circle cx="13" cy="56" r="3.2" fill="#38BDF8" />
              <circle cx="29" cy="59" r="3.2" fill="#EF4444" />
              <circle cx="39" cy="68" r="2.8" fill="#FDE047" />
              <circle cx="10" cy="69" r="2.8" fill="#F472B6" />
            </g>

            {/* Cute Snowman */}
            <g transform="translate(8, 22)">
              {/* Body & Head */}
              <circle cx="28" cy="58" r="18" fill="#FFFFFF" stroke="#BAE6FD" strokeWidth="1.6" />
              <circle cx="28" cy="34" r="13" fill="#FFFFFF" stroke="#BAE6FD" strokeWidth="1.6" />
              {/* Twig Arms */}
              <path d="M12 52 L 2 44 M 44 52 L 53 45" stroke="#78350F" strokeWidth="2.2" strokeLinecap="round" />
              {/* Top Hat */}
              <rect x="14" y="21" width="28" height="3.5" rx="1.7" fill="#1E293B" />
              <rect x="19" y="9" width="18" height="12" rx="2" fill="#1E293B" />
              <rect x="19" y="18" width="18" height="3" fill="#DC2626" />
              {/* Eyes & Rosy Cheeks & Carrot Nose */}
              <circle cx="23.5" cy="32" r="1.7" fill="#0F172A" />
              <circle cx="32.5" cy="32" r="1.7" fill="#0F172A" />
              <circle cx="20.5" cy="36" r="2.4" fill="#FDA4AF" opacity="0.8" />
              <circle cx="35.5" cy="36" r="2.4" fill="#FDA4AF" opacity="0.8" />
              <polygon points="28,34 39,36.5 28,38.5" fill="#F97316" />
              {/* Smile */}
              <path d="M24 39.5 Q 28 42.5, 32 39.5" stroke="#334155" strokeWidth="1.4" strokeLinecap="round" />
              {/* Cozy Red Scarf */}
              <rect x="17" y="43" width="22" height="5" rx="2.5" fill="#DC2626" />
              <rect x="31" y="46" width="5.5" height="12" rx="2" fill="#B91C1C" />
              {/* Coal Buttons */}
              <circle cx="28" cy="54" r="1.8" fill="#1E293B" />
              <circle cx="28" cy="61" r="1.8" fill="#1E293B" />
            </g>

            {/* Wrapped Gift Box */}
            <g transform="translate(50, 74)">
              <rect x="0" y="5" width="20" height="16" rx="2.5" fill="#DC2626" />
              <rect x="-1.5" y="2" width="23" height="5" rx="1.5" fill="#B91C1C" />
              <rect x="8.5" y="2" width="3" height="19" fill="#FBBF24" />
              <circle cx="8" cy="1" r="2.5" fill="#FBBF24" />
              <circle cx="12" cy="1" r="2.5" fill="#FBBF24" />
            </g>

            {isNewYearPeak && (
              <g transform="translate(46, 4)">
                <path d="M8 0 L 9.5 6 L 16 7.5 L 9.5 9 L 8 15 L 6.5 9 L 0 7.5 L 6.5 6 Z" fill="#FBBF24" />
              </g>
            )}
          </svg>
        );

      case 'yalda':
        return (
          <svg width="110" height="96" viewBox="0 0 110 96" fill="none">
            <ellipse cx="55" cy="86" rx="46" ry="7" fill="#3B0764" opacity="0.25" />
            {/* Cute Watermelon Slice */}
            <g transform="translate(10, 42) rotate(-8)">
              <path d="M4 18 A 26 26 0 0 0 56 18 Z" fill="#16A34A" />
              <path d="M7 18 A 23 23 0 0 0 53 18 Z" fill="#DCFCE7" />
              <path d="M10 18 A 20 20 0 0 0 50 18 Z" fill="#E11D48" />
              <circle cx="22" cy="24" r="1.4" fill="#1E293B" />
              <circle cx="30" cy="27" r="1.4" fill="#1E293B" />
              <circle cx="38" cy="24" r="1.4" fill="#1E293B" />
            </g>
            {/* Ruby Pomegranate */}
            <g transform="translate(56, 36)">
              <path d="M17 6 L 14 0 L 20 3 L 23 0 L 26 3 L 32 0 L 29 6 Z" fill="#BE123C" />
              <circle cx="23" cy="23" r="17" fill="#BE123C" />
              <circle cx="18" cy="19" r="3" fill="#FDA4AF" opacity="0.35" />
              <circle cx="27" cy="26" r="2.2" fill="#FECDD3" opacity="0.85" />
              <circle cx="22" cy="30" r="2" fill="#FECDD3" opacity="0.85" />
            </g>
            {/* Warm Yalda Candle */}
            <g transform="translate(46, 20)">
              <ellipse cx="6" cy="4" rx="5" ry="7" fill="#FBBF24" opacity="0.32" />
              <path d="M6 0 C 9 4, 8.5 8, 6 9 C 3.5 8, 3 4, 6 0 Z" fill="#F59E0B" />
              <rect x="2" y="10" width="8" height="20" rx="2" fill="#FFFBEB" />
            </g>
          </svg>
        );

      case 'nowruz':
        return (
          <svg width="112" height="98" viewBox="0 0 112 98" fill="none">
            <ellipse cx="56" cy="89" rx="45" ry="7" fill="#0F766E" opacity="0.14" />
            {/* Lush Green Sabzeh + Red Ribbon */}
            <g transform="translate(62, 34)">
              <path d="M6 48 Q 4 20, 10 8 M 12 48 Q 12 16, 17 5 M 18 48 Q 20 14, 24 8 M 24 48 Q 28 18, 32 11 M 30 48 Q 34 22, 36 14" stroke="#16A34A" strokeWidth="3.2" strokeLinecap="round" />
              <rect x="5" y="40" width="28" height="11" rx="3" fill="#FFFFFF" stroke="#CBD5E1" />
              <rect x="5" y="34" width="28" height="4.5" rx="2" fill="#DC2626" />
            </g>
            {/* Crystal Goldfish Bowl */}
            <g transform="translate(10, 32)">
              <circle cx="26" cy="30" r="22" fill="#E0F2FE" fillOpacity="0.85" stroke="#38BDF8" strokeWidth="1.8" />
              <path d="M8 32 Q 26 26, 44 32 A 20 20 0 0 1 8 32 Z" fill="#BAE6FD" opacity="0.7" />
              <ellipse cx="26" cy="11" rx="12" ry="3.5" fill="#F0F9FF" stroke="#38BDF8" strokeWidth="1.5" />
              {/* Tiny Orange Goldfish */}
              <ellipse cx="24" cy="36" rx="6.5" ry="3.6" fill="#F97316" />
              <polygon points="30,36 36,32 36,40" fill="#FB923C" />
              <circle cx="20.5" cy="35.3" r="0.9" fill="#0F172A" />
            </g>
          </svg>
        );

      case 'chaharshanbe-suri':
        return (
          <svg width="96" height="92" viewBox="0 0 96 92" fill="none">
            <ellipse cx="48" cy="81" rx="36" ry="7" fill="#EA580C" opacity="0.24" />
            <rect x="20" y="70" width="56" height="8" rx="4" fill="#78350F" transform="rotate(-10 48 74)" />
            <rect x="20" y="70" width="56" height="8" rx="4" fill="#92400E" transform="rotate(11 48 74)" />
            <path d="M48 16 C 64 36, 68 58, 48 72 C 28 58, 32 36, 48 16 Z" fill="#EA580C" />
            <path d="M48 28 C 59 42, 60 58, 48 69 C 36 58, 37 42, 48 28 Z" fill="#F59E0B" />
            <path d="M48 41 C 54 50, 54 60, 48 67 C 42 60, 42 50, 48 41 Z" fill="#FEF08A" />
          </svg>
        );

      case 'autumn-fest':
        return (
          <svg width="104" height="94" viewBox="0 0 104 94" fill="none">
            <ellipse cx="52" cy="84" rx="40" ry="7" fill="#D97706" opacity="0.2" />
            {/* Cute Pumpkin */}
            <g transform="translate(22, 24)">
              <rect x="27" y="4" width="7" height="12" rx="3" fill="#15803D" />
              <ellipse cx="30" cy="36" rx="26" ry="20" fill="#EA580C" />
              <ellipse cx="30" cy="36" rx="16" ry="20" fill="#F97316" />
              <ellipse cx="30" cy="36" rx="8" ry="20" fill="#FB923C" />
              {/* Friendly Eyes & Smile */}
              <polygon points="20,30 24,24 27,31" fill="#FEF08A" />
              <polygon points="40,30 36,24 33,31" fill="#FEF08A" />
              <path d="M19 41 Q 30 50, 41 41 Q 30 45, 19 41 Z" fill="#FEF08A" />
            </g>
          </svg>
        );

      case 'eid-celebration':
        return (
          <svg width="96" height="96" viewBox="0 0 96 96" fill="none">
            <circle cx="56" cy="38" r="24" fill="#10B981" opacity="0.14" />
            <path
              d="M62 20 A 20 20 0 1 0 74 54 A 15 15 0 1 1 62 20 Z"
              fill="#F59E0B"
            />
            {/* Hanging Lantern */}
            <g transform="translate(20, 26)">
              <line x1="14" y1="0" x2="14" y2="12" stroke="#059669" strokeWidth="1.6" />
              <polygon points="14,12 24,22 22,48 6,48 4,22" fill="#059669" />
              <rect x="9" y="25" width="10" height="17" rx="3" fill="#FEF08A" />
            </g>
          </svg>
        );

      case 'love-day':
        return (
          <svg width="96" height="92" viewBox="0 0 96 92" fill="none">
            <path
              d="M48 34 C 60 18, 82 28, 48 68 C 14 28, 36 18, 48 34 Z"
              fill="#EC4899"
              opacity="0.9"
            />
            <path
              d="M68 20 C 75 11, 86 17, 68 38 C 50 17, 61 11, 68 20 Z"
              fill="#F43F5E"
              opacity="0.75"
            />
          </svg>
        );

      case 'iran-celebration':
        return (
          <svg width="92" height="92" viewBox="0 0 92 92" fill="none">
            <circle cx="46" cy="46" r="26" fill="#2563EB" opacity="0.12" />
            <path d="M46 14 Q 60 44, 46 76 Q 32 44, 46 14 Z" fill="#0F766E" opacity="0.88" />
            <circle cx="63" cy="27" r="8" fill="#F59E0B" opacity="0.9" />
          </svg>
        );

      case 'mourning-ashura':
        return (
          <svg width="78" height="84" viewBox="0 0 78 84" fill="none">
            <circle cx="39" cy="30" r="20" fill="#F59E0B" opacity="0.15" />
            <path d="M39 18 C 44 26, 43 32, 39 34 C 35 32, 34 26, 39 18 Z" fill="#FBBF24" />
            <rect x="33" y="36" width="12" height="34" rx="2.5" fill="#E2E8F0" opacity="0.85" />
          </svg>
        );

      case 'world-cup':
        return (
          <svg width="114" height="100" viewBox="0 0 114 100" fill="none">
            <ellipse cx="57" cy="90" rx="48" ry="7" fill="#16A34A" opacity="0.22" />
            {/* Golden Championship Trophy */}
            <g transform="translate(48, 12)">
              <path
                d="M12 10 H 36 C 36 28, 29 38, 24 44 C 19 38, 12 28, 12 10 Z"
                fill="#F59E0B"
                stroke="#B45309"
                strokeWidth="1.5"
              />
              <path d="M12 14 C 5 14, 5 26, 13 28 M 36 14 C 43 14, 43 26, 35 28" stroke="#FBBF24" strokeWidth="2.5" strokeLinecap="round" />
              <rect x="20" y="44" width="8" height="14" fill="#D97706" />
              <rect x="13" y="58" width="22" height="8" rx="2.5" fill="#15803D" />
              <circle cx="24" cy="20" r="4" fill="#FEF08A" opacity="0.65" />
            </g>
            {/* Classic Soccer Ball */}
            <g transform="translate(14, 48)">
              <circle cx="20" cy="20" r="16" fill="#FFFFFF" stroke="#15803D" strokeWidth="2" />
              <polygon points="20,11 26,15.5 23.5,22.5 16.5,22.5 14,15.5" fill="#0F172A" />
              <path d="M20 4V11M35 14L26 15.5M30 33L23.5 22.5M10 33L16.5 22.5M5 14L14 15.5" stroke="#0F172A" strokeWidth="1.6" />
            </g>
          </svg>
        );

      case 'olympics':
        return (
          <svg width="116" height="100" viewBox="0 0 116 100" fill="none">
            <ellipse cx="58" cy="90" rx="46" ry="7" fill="#0284C7" opacity="0.16" />
            {/* Olympic Torch */}
            <g transform="translate(14, 14)">
              <path d="M18 4 C 26 14, 24 24, 18 28 C 12 24, 10 14, 18 4 Z" fill="#F97316" />
              <path d="M18 11 C 22 17, 21 23, 18 26 C 15 23, 14 17, 18 11 Z" fill="#FDE047" />
              <polygon points="10,28 26,28 22,68 14,68" fill="#D97706" />
              <rect x="8" y="26" width="20" height="4" rx="2" fill="#FBBF24" />
            </g>
            {/* 5 Olympic Rings + Gold Medal */}
            <g transform="translate(46, 36)" className="text-[var(--text-primary)]">
              <circle cx="12" cy="12" r="8" stroke="#0284C7" strokeWidth="2.4" />
              <circle cx="30" cy="12" r="8" stroke="currentColor" strokeWidth="2.4" />
              <circle cx="48" cy="12" r="8" stroke="#DC2626" strokeWidth="2.4" />
              <circle cx="21" cy="20" r="8" stroke="#EAB308" strokeWidth="2.4" />
              <circle cx="39" cy="20" r="8" stroke="#16A34A" strokeWidth="2.4" />
            </g>
          </svg>
        );

      case 'winter-olympics':
        return (
          <svg width="118" height="100" viewBox="0 0 118 100" fill="none">
            <ellipse cx="59" cy="90" rx="48" ry="7" fill="#38BDF8" opacity="0.22" />
            {/* Alpine Mountain Peaks */}
            <polygon points="12,84 42,24 72,84" fill="#0369A1" opacity="0.85" />
            <polygon points="48,84 78,30 106,84" fill="#0284C7" opacity="0.8" />
            {/* Snow Caps */}
            <polygon points="42,24 31,46 39,43 44,48 53,46" fill="#FFFFFF" />
            <polygon points="78,30 68,49 75,47 80,51 88,49" fill="#FFFFFF" />
            {/* 5 Olympic Rings Crest */}
            <g transform="translate(30, 56)">
              <circle cx="10" cy="10" r="6" stroke="#38BDF8" strokeWidth="2" />
              <circle cx="23" cy="10" r="6" stroke="#FFFFFF" strokeWidth="2" />
              <circle cx="36" cy="10" r="6" stroke="#EF4444" strokeWidth="2" />
              <circle cx="16.5" cy="16" r="6" stroke="#FACC15" strokeWidth="2" />
              <circle cx="29.5" cy="16" r="6" stroke="#22C55E" strokeWidth="2" />
            </g>
          </svg>
        );
    }
  };

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none hidden sm:block fixed bottom-3 ${sideClass} z-20 select-none`}
    >
      <div className="hengam-float-bob">{renderScene()}</div>
    </div>
  );
};

export const FestiveAtmosphere: React.FC<FestiveAtmosphereProps> = ({
  activeTheme,
  blendedTheme = null,
  todayIso,
  focusMode,
  isDark,
  language,
  animationIntensity = 'full',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [systemReducedMotion, setSystemReducedMotion] = useState(false);

  const dynamicTheme = useMemo(
    () => (isDynamicTheme(activeTheme) ? activeTheme : null),
    [activeTheme]
  );

  const activeBlend = useMemo(
    () =>
      blendedTheme &&
      blendedTheme !== dynamicTheme &&
      dynamicTheme !== 'mourning-ashura' &&
      blendedTheme !== 'mourning-ashura'
        ? blendedTheme
        : null,
    [blendedTheme, dynamicTheme]
  );

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setSystemReducedMotion(mq.matches);
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);

  const reducedMotion = systemReducedMotion || animationIntensity === 'off';
  const isSubtle = animationIntensity === 'subtle';

  useEffect(() => {
    if (!dynamicTheme || focusMode || reducedMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const primarySpec = getParticleSpec(dynamicTheme, todayIso, isDark);
    const blendSpec = activeBlend ? getParticleSpec(activeBlend, todayIso, isDark) : null;
    const count = isSubtle
      ? Math.max(10, Math.floor(primarySpec.count * 0.45))
      : blendSpec
      ? Math.min(72, Math.round(primarySpec.count * 1.15))
      : primarySpec.count;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const pickKind = (idx: number): ParticleKind => {
      if (blendSpec && idx % 5 < 2) return blendSpec.kind;
      return primarySpec.kind;
    };

    const particles: Particle[] = Array.from({ length: count }, (_, idx) =>
      createParticle(width, height, pickKind(idx), isDark, true)
    );

    let rafId = 0;
    const renderFrame = () => {
      if (!document.hidden) {
        ctx.clearRect(0, 0, width, height);
        for (let i = 0; i < particles.length; i += 1) {
          const p = particles[i];
          p.wobblePhase += p.wobbleSpeed;
          p.x += p.vx + Math.sin(p.wobblePhase) * 0.35;
          p.y += p.vy;
          p.angle += p.spin;

          const outBottom = p.vy >= 0 && p.y > height + 20;
          const outTop = p.vy < 0 && p.y < -20;
          const outSide = p.x < -28 || p.x > width + 28;
          if (outBottom || outTop || outSide) {
            particles[i] = createParticle(width, height, p.kind, isDark, false);
          } else {
            drawParticle(ctx, p, p.kind);
          }
        }
      }
      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);
    window.addEventListener('resize', resize);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [activeBlend, dynamicTheme, focusMode, isDark, isSubtle, reducedMotion, todayIso]);

  if (!dynamicTheme || focusMode) {
    return null;
  }

  const showSanta = dynamicTheme === 'holiday-season' || activeBlend === 'holiday-season';
  const showSwallow = !showSanta && (dynamicTheme === 'nowruz' || activeBlend === 'nowruz');
  const sportsSkyTheme: 'world-cup' | 'olympics' | 'winter-olympics' | null =
    !showSanta && !showSwallow
      ? dynamicTheme === 'world-cup' || dynamicTheme === 'olympics' || dynamicTheme === 'winter-olympics'
        ? dynamicTheme
        : activeBlend === 'world-cup' || activeBlend === 'olympics' || activeBlend === 'winter-olympics'
        ? activeBlend
        : null
      : null;

  return (
    <>
      {!reducedMotion && (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-10"
        />
      )}

      <FestiveGarlandBar theme={dynamicTheme} blendedTheme={activeBlend} isDark={isDark} />

      {!reducedMotion && !isSubtle && showSanta && <SantaSleighSkyScene isDark={isDark} />}
      {!reducedMotion && !isSubtle && showSwallow && <SpringSwallowSkyScene />}
      {!reducedMotion && !isSubtle && sportsSkyTheme && <SportsSkyScene theme={sportsSkyTheme} />}

      <CornerDecorMascot
        theme={dynamicTheme}
        todayIso={todayIso}
        language={language}
      />

      {activeBlend && (
        <CornerDecorMascot
          theme={activeBlend}
          todayIso={todayIso}
          language={language}
          oppositeSide
        />
      )}
    </>
  );
};
