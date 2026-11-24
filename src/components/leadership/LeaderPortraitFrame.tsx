import React from 'react';

interface LeaderPortraitFrameProps {
  leaderId: 'hitendra-thakur' | 'kshitij-thakur' | 'rajesh-patil';
  src: string;
  alt: string;
  kicker?: string;
  title?: string;
  heightClass?: string;
  className?: string;
  hoverZoom?: boolean;
}

/**
 * Calibrated studio portrait framing ensuring all three principal leadership cards
 * share identical container dimensions, unified deep-royal-blue studio backdrop,
 * matched perceived head size, eye-line alignment, and proportional shoulder framing
 * without distorting faces or altering authentic features.
 */
const LEADER_FRAMING: Record<
  LeaderPortraitFrameProps['leaderId'],
  { imgClass: string; style: React.CSSProperties }
> = {
  'hitendra-thakur': {
    imgClass: 'h-[84%] w-auto max-w-[90%] object-contain object-bottom',
    style: { transform: 'translateY(2%) scale(0.97)', transformOrigin: 'bottom center' }
  },
  'kshitij-thakur': {
    imgClass: 'h-[88%] w-auto max-w-[90%] object-contain object-bottom',
    style: { transform: 'translateY(12%) scale(0.98)', transformOrigin: 'bottom center' }
  },
  'rajesh-patil': {
    imgClass: 'h-[86%] w-auto max-w-[88%] object-contain object-bottom',
    style: { transform: 'translateY(0%) scale(0.97)', transformOrigin: 'bottom center' }
  }
};

export const LeaderPortraitFrame: React.FC<LeaderPortraitFrameProps> = ({
  leaderId,
  src,
  alt,
  kicker,
  title,
  heightClass = 'h-80 sm:h-[340px]',
  className = '',
  hoverZoom = true
}) => {
  const framing = LEADER_FRAMING[leaderId];
  const hasOverlay = Boolean(kicker || title);

  return (
    <div
      className={`relative w-full ${heightClass} overflow-hidden flex items-end justify-center select-none bg-[#0D2152] ${className}`}
    >
      {/* Unified studio lighting vignette + subtle architectural royal-blue & gold rim glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 68% 58% at 50% 34%, rgba(36, 92, 206, 0.50) 0%, rgba(16, 40, 93, 0.94) 62%, rgba(8, 20, 50, 1) 100%)'
        }}
      />
      <div
        className="absolute inset-0 pointer-events-none opacity-45"
        style={{
          background:
            'radial-gradient(circle at 50% 28%, rgba(215, 180, 91, 0.16) 0%, rgba(215, 180, 91, 0) 52%)'
        }}
      />

      {/* Subtle gold architectural horizon hairline */}
      <div
        className="absolute inset-x-6 top-5 h-px pointer-events-none opacity-40"
        style={{
          background: 'linear-gradient(90deg, transparent 0%, #D7B45B 50%, transparent 100%)'
        }}
      />

      {/* Portrait image with individually calibrated eye-line and head-scale parity */}
      <div
        className={`relative z-10 w-full h-full flex items-end justify-center pt-7 px-4 transition-transform duration-500 ease-out ${
          hoverZoom ? 'group-hover:scale-[1.03]' : ''
        }`}
      >
        <img
          src={src}
          alt={alt}
          style={framing.style}
          className={`${framing.imgClass} drop-shadow-[0_14px_28px_rgba(4,12,32,0.52)]`}
          loading="lazy"
        />
      </div>

      {/* Soft bottom vignette to anchor torso seamlessly into the card */}
      <div
        className={`absolute inset-x-0 bottom-0 pointer-events-none z-20 ${
          hasOverlay ? 'h-32' : 'h-16'
        }`}
        style={{
          background: hasOverlay
            ? 'linear-gradient(to top, rgba(6, 17, 44, 0.98) 0%, rgba(6, 17, 44, 0.78) 52%, rgba(6, 17, 44, 0) 100%)'
            : 'linear-gradient(to top, rgba(8, 20, 50, 0.90) 0%, rgba(8, 20, 50, 0) 100%)'
        }}
      />

      {hasOverlay && (
        <div className="absolute inset-x-5 bottom-3.5 z-30 text-white">
          {kicker && (
            <p className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#FFEB00]">
              {kicker}
            </p>
          )}
          {title && (
            <h3 className="text-xl font-black font-marathi leading-tight mt-0.5 drop-shadow-sm">
              {title}
            </h3>
          )}
        </div>
      )}
    </div>
  );
};
