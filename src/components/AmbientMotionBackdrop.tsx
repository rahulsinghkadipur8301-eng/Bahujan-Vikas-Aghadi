import React from 'react';

interface AmbientMotionBackdropProps {
  /** 'hero' for rich visible homepage first-screen motion, 'warm' for alabaster sections, 'crisp' for white sections, 'sports' for kinetic arcs */
  variant?: 'hero' | 'light' | 'warm' | 'crisp' | 'sports';
}

const SECTION_SPARKS = [
  { left: '9%', top: '22%', size: 6, delay: '0s' },
  { left: '26%', top: '72%', size: 5, delay: '1.3s' },
  { left: '52%', top: '18%', size: 5, delay: '2.4s' },
  { left: '78%', top: '28%', size: 6, delay: '0.8s' },
  { left: '89%', top: '66%', size: 5, delay: '1.9s' }
] as const;

const HERO_SPARKS = [
  { left: '7%', top: '18%', size: 7, delay: '0s' },
  { left: '16%', top: '68%', size: 6, delay: '1.1s' },
  { left: '25%', top: '24%', size: 6, delay: '2.1s' },
  { left: '36%', top: '76%', size: 6, delay: '0.6s' },
  { left: '49%', top: '14%', size: 6, delay: '1.7s' },
  { left: '64%', top: '74%', size: 6, delay: '2.6s' },
  { left: '75%', top: '22%', size: 7, delay: '0.9s' },
  { left: '85%', top: '56%', size: 6, delay: '1.8s' },
  { left: '92%', top: '18%', size: 6, delay: '2.4s' },
  { left: '12%', top: '44%', size: 5, delay: '2.9s' },
  { left: '88%', top: '82%', size: 6, delay: '0.4s' }
] as const;

/**
 * Light-Canvas GPU-Composited Living Motion Backdrop (Zero Blue Section Fill!):
 * - 'hero': Rich multi-layer visible-screen motion (dual aurora ribbons, sweeping golden sunbeam,
 *   11 floating golden particles, counter-rotating architectural rings & kinetic coastal waves)
 * - Other variants: Lightweight contained motion for smooth 60fps scrolling on iOS, Android & Desktop
 */
export const AmbientMotionBackdrop: React.FC<AmbientMotionBackdropProps> = ({
  variant = 'light'
}) => {
  const isHero = variant === 'hero';
  const isSports = variant === 'sports';
  const isWarm = variant === 'warm' || variant === 'light' || isHero;
  const sparks = isHero ? HERO_SPARKS : SECTION_SPARKS;

  return (
    <div
      aria-hidden="true"
      data-testid={`ambient-motion-${variant}`}
      className="pointer-events-none absolute inset-0 overflow-hidden select-none z-0 [contain:layout_paint]"
    >
      {/* Subtle architectural dot-grid foundation */}
      <div className={`absolute inset-0 geo-dots-pattern-subtle ${isHero ? 'opacity-90' : 'opacity-70'}`} />

      {/* Primary drifting luminous champagne-gold aurora ribbon */}
      <div
        className="bva-aurora-ribbon absolute -top-20 -inset-x-[14%] h-[260px] sm:h-[360px]"
        style={{
          background: isHero
            ? 'linear-gradient(108deg, transparent 6%, rgba(255, 240, 51, 0.30) 32%, rgba(212, 160, 0, 0.20) 54%, rgba(255, 248, 220, 0.26) 72%, transparent 94%)'
            : isWarm
            ? 'linear-gradient(108deg, transparent 10%, rgba(255, 240, 51, 0.18) 36%, rgba(212, 160, 0, 0.12) 56%, transparent 92%)'
            : 'linear-gradient(108deg, transparent 12%, rgba(212, 160, 0, 0.11) 40%, rgba(255, 240, 51, 0.12) 62%, transparent 90%)'
        }}
      />

      {/* Hero-only counter-drifting lower aurora ribbon & diagonal light-beam sweep */}
      {isHero && (
        <>
          <div
            className="bva-ribbon-reverse absolute bottom-[-8%] -inset-x-[14%] h-[220px] sm:h-[300px]"
            style={{
              background:
                'linear-gradient(252deg, transparent 8%, rgba(212, 160, 0, 0.22) 36%, rgba(255, 240, 51, 0.26) 58%, transparent 90%)'
            }}
          />
          <div
            className="bva-beam-sweep absolute inset-y-0 -left-1/3 w-1/2"
            style={{
              background:
                'linear-gradient(105deg, transparent 0%, rgba(255, 243, 180, 0.36) 48%, rgba(255, 240, 51, 0.20) 58%, transparent 100%)'
            }}
          />
        </>
      )}

      {/* Drifting warm golden light orb (top-left) */}
      <div
        className="bva-orb-drift-a absolute -top-24 -left-20 w-[320px] h-[320px] sm:w-[560px] sm:h-[560px] rounded-full"
        style={{
          background: isHero
            ? 'radial-gradient(circle, rgba(255, 240, 51, 0.40) 0%, rgba(212, 160, 0, 0.18) 42%, transparent 72%)'
            : isWarm
            ? 'radial-gradient(circle, rgba(255, 240, 51, 0.28) 0%, rgba(212, 160, 0, 0.12) 40%, transparent 70%)'
            : 'radial-gradient(circle, rgba(212, 160, 0, 0.17) 0%, rgba(255, 240, 51, 0.08) 42%, transparent 70%)'
        }}
      />

      {/* Drifting champagne-gold orb (bottom-right) */}
      <div
        className="bva-orb-drift-b absolute -bottom-28 -right-20 w-[320px] h-[320px] sm:w-[540px] sm:h-[540px] rounded-full"
        style={{
          background: isHero
            ? 'radial-gradient(circle, rgba(212, 160, 0, 0.24) 0%, rgba(255, 240, 51, 0.15) 44%, transparent 72%)'
            : 'radial-gradient(circle, rgba(7, 57, 151, 0.08) 0%, rgba(212, 160, 0, 0.07) 44%, transparent 70%)'
        }}
      />

      {/* Floating golden light particles */}
      {sparks.map((spark, idx) => (
        <span
          key={idx}
          className="bva-gold-mote absolute rounded-full"
          style={{
            left: spark.left,
            top: spark.top,
            width: `${spark.size}px`,
            height: `${spark.size}px`,
            animationDelay: spark.delay,
            background: isHero
              ? 'radial-gradient(circle, rgba(212, 160, 0, 0.90) 0%, rgba(255, 240, 51, 0.70) 55%, transparent 100%)'
              : 'radial-gradient(circle, rgba(212, 160, 0, 0.72) 0%, rgba(255, 240, 51, 0.48) 55%, transparent 100%)',
            boxShadow: isHero
              ? '0 0 16px rgba(212, 160, 0, 0.58)'
              : '0 0 10px rgba(212, 160, 0, 0.38)'
          }}
        />
      ))}

      {/* Rotating architectural concentric compass rings (mobile + desktop on Hero) */}
      <div
        className={`absolute -top-14 right-[4%] rounded-full border border-dashed border-[#0A1B42]/[0.13] animate-[spin_52s_linear_infinite] ${
          isHero ? 'w-[170px] h-[170px] sm:w-[290px] sm:h-[290px]' : 'hidden sm:block w-[220px] h-[220px]'
        }`}
      />
      <div
        className={`absolute bottom-8 left-[3%] rounded-full border border-dotted border-[#D4A000]/[0.38] animate-[spin_66s_linear_infinite_reverse] ${
          isHero ? 'w-[150px] h-[150px] sm:w-[240px] sm:h-[240px]' : 'hidden sm:block w-[190px] h-[190px]'
        }`}
      />

      {/* Kinetic dashed golden orbital arcs on Hero & Sports */}
      {(isHero || isSports) && (
        <svg
          viewBox="0 0 1440 420"
          preserveAspectRatio="none"
          className={`absolute inset-x-0 top-0 w-full h-full ${isHero ? 'opacity-[0.24]' : 'opacity-[0.16]'}`}
          fill="none"
        >
          <path
            d="M-40 90 C 280 20, 640 180, 1020 75 C 1220 20, 1360 90, 1500 50"
            stroke="#0A1B42"
            strokeWidth="1.5"
            strokeDasharray="10 14"
            className="bva-track-dash"
          />
          <path
            d="M-40 126 C 280 56, 640 216, 1020 111 C 1220 56, 1360 126, 1500 86"
            stroke="#D4A000"
            strokeWidth="2.0"
            strokeDasharray="14 10"
            className="bva-track-dash"
          />
          {isHero && (
            <path
              d="M-40 310 C 340 220, 720 390, 1140 275 C 1290 235, 1390 295, 1500 265"
              stroke="#D4A000"
              strokeWidth="1.6"
              strokeDasharray="8 12"
              className="bva-track-dash"
            />
          )}
        </svg>
      )}

      {/* Gentle sweeping Arabian Sea coastal topographic contour curves */}
      <svg
        viewBox="0 0 1440 360"
        preserveAspectRatio="none"
        className={`bva-wave-glide absolute inset-x-0 bottom-0 w-[125%] h-36 sm:h-52 ${
          isHero ? 'opacity-[0.22]' : 'opacity-[0.12]'
        }`}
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
          strokeWidth="1.8"
        />
        <path
          d="M0 320 C 280 265, 640 355, 960 285 C 1180 235, 1330 320, 1440 278"
          stroke="#073997"
          strokeWidth="1.1"
          strokeDasharray="6 10"
        />
      </svg>
    </div>
  );
};
