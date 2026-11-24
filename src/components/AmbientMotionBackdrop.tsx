import React from 'react';

interface AmbientMotionBackdropProps {
  /** 'warm' for alabaster/ivory sections, 'crisp' for pure white gallery sections, 'sports' for dynamic kinetic arcs */
  variant?: 'light' | 'warm' | 'crisp' | 'sports';
}

/**
 * Light-Canvas GPU-Composited Living Motion Backdrop (Zero Blue Section Fill!):
 * - Soft drifting warm-gold (#FFF033 / #D4A000) & cool-sky feathered radial light orbs (zero heavy blur filters for 60fps mobile)
 * - Subtle rotating architectural contour arcs & gliding Arabian Sea topographic ribbons
 * - Strictly compositor-only (transform + opacity) and respects prefers-reduced-motion
 */
export const AmbientMotionBackdrop: React.FC<AmbientMotionBackdropProps> = ({
  variant = 'light'
}) => {
  const isSports = variant === 'sports';
  const isWarm = variant === 'warm' || variant === 'light';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none z-0"
    >
      {/* Subtle architectural dot-grid drift */}
      <div className="absolute inset-0 geo-dots-pattern-subtle opacity-70" />

      {/* Slowly drifting warm golden light orb (top-left) — naturally feathered radial gradient */}
      <div
        className="bva-orb-drift-a absolute -top-32 -left-28 w-[420px] h-[420px] sm:w-[580px] sm:h-[580px] rounded-full will-change-transform"
        style={{
          background: isWarm
            ? 'radial-gradient(circle, rgba(255, 240, 51, 0.22) 0%, rgba(212, 160, 0, 0.09) 38%, transparent 70%)'
            : 'radial-gradient(circle, rgba(212, 160, 0, 0.14) 0%, rgba(255, 240, 51, 0.06) 40%, transparent 70%)'
        }}
      />

      {/* Slowly drifting cool-ice architectural light orb (bottom-right) */}
      <div
        className="bva-orb-drift-b absolute -bottom-36 -right-28 w-[420px] h-[420px] sm:w-[580px] sm:h-[580px] rounded-full will-change-transform"
        style={{
          background:
            'radial-gradient(circle, rgba(7, 57, 151, 0.085) 0%, rgba(148, 163, 184, 0.045) 42%, transparent 70%)'
        }}
      />

      {/* Center-top soft luminous champagne glow */}
      <div
        className="bva-orb-drift-c absolute top-1/4 left-1/2 -translate-x-1/2 w-[360px] h-[360px] sm:w-[500px] sm:h-[500px] rounded-full will-change-transform"
        style={{
          background:
            'radial-gradient(circle, rgba(255, 240, 51, 0.12) 0%, rgba(212, 160, 0, 0.045) 40%, transparent 68%)'
        }}
      />

      {/* Floating subtle architectural concentric rings (pure CSS compositor rotation) */}
      <div
        className="hidden md:block absolute -top-20 right-[8%] w-[260px] h-[260px] rounded-full border border-dashed border-[#0A1B42]/[0.08] animate-[spin_64s_linear_infinite]"
      />
      <div
        className="hidden md:block absolute bottom-10 left-[5%] w-[210px] h-[210px] rounded-full border border-dotted border-[#D4A000]/[0.2] animate-[spin_82s_linear_infinite_reverse]"
      />

      {/* Kinetic track rings accent specifically for Youth, Education & Sports */}
      {isSports && (
        <svg
          viewBox="0 0 1440 420"
          preserveAspectRatio="none"
          className="absolute inset-x-0 top-0 w-full h-full opacity-[0.12]"
          fill="none"
        >
          <path
            d="M-40 90 C 280 20, 640 180, 1020 75 C 1220 20, 1360 90, 1500 50"
            stroke="#0A1B42"
            strokeWidth="1.4"
            strokeDasharray="10 14"
            className="bva-track-dash"
          />
          <path
            d="M-40 120 C 280 50, 640 210, 1020 105 C 1220 50, 1360 120, 1500 80"
            stroke="#D4A000"
            strokeWidth="1.6"
            strokeDasharray="14 10"
            className="bva-track-dash"
          />
        </svg>
      )}

      {/* Gentle sweeping Arabian Sea coastal topographic contour curves */}
      <svg
        viewBox="0 0 1440 360"
        preserveAspectRatio="none"
        className="bva-wave-glide absolute inset-x-0 bottom-0 w-[125%] h-40 sm:h-52 opacity-[0.09]"
        fill="none"
      >
        <path
          d="M0 240 C 260 150, 520 310, 820 215 C 1060 140, 1260 265, 1440 190"
          stroke="#0A1B42"
          strokeWidth="1.4"
        />
        <path
          d="M0 285 C 310 195, 590 345, 890 250 C 1140 175, 1300 295, 1440 235"
          stroke="#D4A000"
          strokeWidth="1.3"
        />
        <path
          d="M0 320 C 280 265, 640 355, 960 285 C 1180 235, 1330 320, 1440 278"
          stroke="#073997"
          strokeWidth="0.95"
          strokeDasharray="6 10"
        />
      </svg>
    </div>
  );
};
