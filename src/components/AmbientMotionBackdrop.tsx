import React from 'react';

interface AmbientMotionBackdropProps {
  /** 'hero' for calm living homepage backdrop, 'warm'/'crisp'/'light'/'sports' for minimal section backdrops */
  variant?: 'hero' | 'light' | 'warm' | 'crisp' | 'sports';
}

const MINIMAL_HERO_MOTES = [
  { left: '10%', top: '22%', size: 5, delay: '0s' },
  { left: '28%', top: '74%', size: 4, delay: '1.6s' },
  { left: '52%', top: '16%', size: 4, delay: '2.8s' },
  { left: '78%', top: '24%', size: 5, delay: '1.1s' },
  { left: '89%', top: '68%', size: 4, delay: '2.2s' }
] as const;

const MINIMAL_SECTION_MOTES = [
  { left: '12%', top: '24%', size: 4, delay: '0.4s' },
  { left: '56%', top: '18%', size: 4, delay: '1.9s' },
  { left: '86%', top: '66%', size: 4, delay: '1.1s' }
] as const;

/**
 * Minimal Living Light-Canvas Ambient Backdrop (Zero Blue Section Fill):
 * - Calm, visibly animated yet uncluttered: subtle dot texture, one soft aurora drift,
 *   gentle warm radial orbs, minimal floating golden motes (5 on hero / 3 on sections),
 *   one whisper-thin rotating architectural ring, and a delicate coastal contour glide.
 */
export const AmbientMotionBackdrop: React.FC<AmbientMotionBackdropProps> = ({
  variant = 'light'
}) => {
  const isHero = variant === 'hero';
  const isWarm = variant === 'warm' || variant === 'light' || isHero;
  const motes = isHero ? MINIMAL_HERO_MOTES : MINIMAL_SECTION_MOTES;

  return (
    <div
      aria-hidden="true"
      data-testid={`ambient-motion-${variant}`}
      data-motion-density="minimal"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none z-0 [contain:layout_paint]"
    >
      {/* Subtle architectural dot-grid texture */}
      <div
        className={`absolute inset-0 geo-dots-pattern-subtle ${
          isHero ? 'opacity-50' : 'opacity-35'
        }`}
      />

      {/* Single soft drifting champagne-gold aurora ribbon */}
      <div
        className="bva-aurora-ribbon absolute -top-20 -inset-x-[12%] h-[220px] sm:h-[300px]"
        style={{
          background: isHero
            ? 'linear-gradient(108deg, transparent 10%, rgba(255, 240, 51, 0.18) 38%, rgba(212, 160, 0, 0.11) 58%, transparent 90%)'
            : isWarm
            ? 'linear-gradient(108deg, transparent 12%, rgba(255, 240, 51, 0.11) 40%, rgba(212, 160, 0, 0.06) 60%, transparent 90%)'
            : 'linear-gradient(108deg, transparent 14%, rgba(212, 160, 0, 0.07) 44%, rgba(255, 240, 51, 0.06) 64%, transparent 88%)'
        }}
      />

      {/* Gentle slow-drifting warm gold orb (top-left) */}
      <div
        className="bva-orb-drift-a absolute -top-28 -left-24 w-[320px] h-[320px] sm:w-[500px] sm:h-[500px] rounded-full"
        style={{
          background: isHero
            ? 'radial-gradient(circle, rgba(255, 240, 51, 0.24) 0%, rgba(212, 160, 0, 0.10) 44%, transparent 72%)'
            : isWarm
            ? 'radial-gradient(circle, rgba(255, 240, 51, 0.14) 0%, rgba(212, 160, 0, 0.05) 44%, transparent 70%)'
            : 'radial-gradient(circle, rgba(212, 160, 0, 0.09) 0%, transparent 68%)'
        }}
      />

      {/* Soft counter-drifting champagne orb (bottom-right) */}
      <div
        className="bva-orb-drift-b absolute -bottom-28 -right-24 w-[280px] h-[280px] sm:w-[440px] sm:h-[440px] rounded-full"
        style={{
          background: isHero
            ? 'radial-gradient(circle, rgba(212, 160, 0, 0.14) 0%, rgba(255, 240, 51, 0.07) 45%, transparent 72%)'
            : 'radial-gradient(circle, rgba(212, 160, 0, 0.06) 0%, transparent 70%)'
        }}
      />

      {/* Minimal delicate floating golden motes */}
      {motes.map((mote, idx) => (
        <span
          key={idx}
          className="bva-gold-mote absolute rounded-full"
          style={{
            left: mote.left,
            top: mote.top,
            width: `${mote.size}px`,
            height: `${mote.size}px`,
            animationDelay: mote.delay,
            background: isHero
              ? 'radial-gradient(circle, rgba(212, 160, 0, 0.72) 0%, rgba(255, 240, 51, 0.45) 55%, transparent 100%)'
              : 'radial-gradient(circle, rgba(212, 160, 0, 0.50) 0%, rgba(255, 240, 51, 0.28) 55%, transparent 100%)',
            boxShadow: isHero
              ? '0 0 10px rgba(212, 160, 0, 0.35)'
              : '0 0 6px rgba(212, 160, 0, 0.22)'
          }}
        />
      ))}

      {/* Single whisper-thin slow-rotating architectural ring */}
      <div
        className={`absolute -top-16 right-[5%] rounded-full border border-dashed border-[#0A1B42]/[0.08] animate-[spin_68s_linear_infinite] ${
          isHero
            ? 'w-[170px] h-[170px] sm:w-[270px] sm:h-[270px]'
            : 'hidden sm:block w-[200px] h-[200px]'
        }`}
      />

      {/* Delicate gliding coastal horizon contour */}
      <svg
        viewBox="0 0 1440 280"
        preserveAspectRatio="none"
        className={`bva-wave-glide absolute inset-x-0 bottom-0 w-[114%] h-28 sm:h-40 ${
          isHero ? 'opacity-[0.16]' : 'opacity-[0.08]'
        }`}
        fill="none"
      >
        <path
          d="M0 170 C 310 105, 650 225, 1020 145 C 1200 108, 1340 165, 1440 132"
          stroke="#0A1B42"
          strokeWidth="1.05"
          strokeOpacity="0.45"
        />
        <path
          d="M0 205 C 320 145, 680 250, 1040 182 C 1220 148, 1340 200, 1440 172"
          stroke="#D4A000"
          strokeWidth="1.4"
        />
      </svg>
    </div>
  );
};

