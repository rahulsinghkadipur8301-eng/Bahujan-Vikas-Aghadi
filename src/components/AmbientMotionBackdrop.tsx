import React from 'react';

interface AmbientMotionBackdropProps {
  /** 'hero' for calm living homepage backdrop, 'warm'/'crisp'/'light'/'sports' for minimal section backdrops */
  variant?: 'hero' | 'light' | 'warm' | 'crisp' | 'sports';
}

/**
 * Minimal Living Light-Canvas Ambient Backdrop:
 * Subtle dot-grid architectural texture so the ONE continuous 3D glass ribbon leads.
 */
export const AmbientMotionBackdrop: React.FC<AmbientMotionBackdropProps> = ({
  variant = 'light'
}) => {
  const isHero = variant === 'hero';
  const isWarm = variant === 'warm' || variant === 'light' || isHero;

  return (
    <div
      aria-hidden="true"
      data-testid={`ambient-motion-${variant}`}
      data-motion-density="minimal"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none z-0 [contain:layout_paint]"
    >
      {/* Ultra-restrained architectural dot-grid whisper (lets the ONE continuous 3D glass ribbon lead) */}
      <div
        className={`absolute inset-0 geo-dots-pattern-subtle ${
          isWarm ? 'opacity-[0.22]' : 'opacity-[0.16]'
        }`}
      />
    </div>
  );
};

