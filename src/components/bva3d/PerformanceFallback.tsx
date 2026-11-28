import React from 'react';
import { BVA_MARATHI_PHRASES } from '../../utils/marathiTypographyMath';

/**
 * Clean static BVA political & regional identity background fallback displayed when
 * `prefers-reduced-motion` is enabled or WebGL is unavailable/context-lost.
 * Features restrained deep navy-blue (#10285D) & dark golden-yellow (#C49A16) regional
 * contour curves, community network rings, and subtle authentic Devanagari identity typography.
 */
export const PerformanceFallback: React.FC = () => {
  return (
    <div
      data-testid="bva3d-reduced-fallback"
      aria-hidden="true"
      className="fixed inset-0 z-[1] pointer-events-none select-none overflow-hidden"
    >
      <svg
        viewBox="0 0 1440 900"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full opacity-55"
      >
        <defs>
          <radialGradient id="bvaGoldGlow" cx="76%" cy="30%" r="36%">
            <stop offset="0%" stopColor="#C49A16" stopOpacity="0.22" />
            <stop offset="55%" stopColor="#10285D" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#FAF9F5" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="bvaRibbonIdentity" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#10285D" stopOpacity="0" />
            <stop offset="35%" stopColor="#10285D" stopOpacity="0.24" />
            <stop offset="68%" stopColor="#C49A16" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#C49A16" stopOpacity="0" />
          </linearGradient>
        </defs>

        <rect width="1440" height="900" fill="url(#bvaGoldGlow)" />

        <path
          d="M -60 660 C 260 440, 560 580, 920 350 C 1140 210, 1300 250, 1500 180"
          stroke="url(#bvaRibbonIdentity)"
          strokeWidth="22"
          strokeLinecap="round"
        />
        <path
          d="M -40 250 C 310 380, 680 190, 1020 430 C 1220 570, 1360 520, 1500 460"
          stroke="#10285D"
          strokeOpacity="0.14"
          strokeWidth="10"
          strokeLinecap="round"
        />

        <circle
          cx="1090"
          cy="285"
          r="148"
          stroke="#C49A16"
          strokeOpacity="0.26"
          strokeWidth="1.5"
          strokeDasharray="12 10"
        />
        <circle
          cx="1090"
          cy="285"
          r="192"
          stroke="#10285D"
          strokeOpacity="0.2"
          strokeWidth="1.2"
        />

        <text
          x="720"
          y="150"
          textAnchor="middle"
          fill="#10285D"
          fillOpacity="0.12"
          fontSize="44"
          fontWeight="800"
          fontFamily="'Noto Sans Devanagari', 'Mukta', sans-serif"
        >
          {BVA_MARATHI_PHRASES.fullTheme}
        </text>
      </svg>
    </div>
  );
};
