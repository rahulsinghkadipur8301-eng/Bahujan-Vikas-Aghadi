import React, { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { Lang } from '../../data/dossier/types';

interface AppaAmcheVideoCardProps {
  currentLang: Lang;
  src?: string;
  ariaLabel?: string;
  testId?: string;
  className?: string;
}

/**
 * High-quality cinematic autoplay-loop video player with ONLY a crisp Mute / Unmute toggle,
 * IntersectionObserver off-screen pause, and tab-visibility pause.
 * Used for the Homepage "APPA AMCHE" feature and each individual Leader Dossier video.
 */
export const AppaAmcheVideoCard: React.FC<AppaAmcheVideoCardProps> = ({
  currentLang,
  src = '/videos/appa_amche_bva.mp4',
  ariaLabel,
  testId = 'appa-amche-video-card',
  className = ''
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isMuted, setIsMuted] = useState(true);

  useEffect(() => {
    const video = videoRef.current;
    const container = containerRef.current;
    if (!video || !container) return;

    // Reset muted autoplay cleanly whenever switching video sources (e.g., switching leader dossiers)
    video.muted = true;
    setIsMuted(true);

    const prefersReduced =
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

    const tryPlay = () => {
      if (prefersReduced || document.hidden) return;
      video.play().catch(() => {
        // Autoplay may be deferred until user interaction
      });
    };

    const observer =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              const entry = entries[0];
              if (entry?.isIntersecting) {
                tryPlay();
              } else {
                video.pause();
              }
            },
            { threshold: 0.2 }
          )
        : null;

    observer?.observe(container);

    const onVisibility = () => {
      if (document.hidden) {
        video.pause();
      } else {
        tryPlay();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      observer?.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [src]);

  const handleToggleMute = () => {
    const video = videoRef.current;
    if (!video) return;

    const nextMuted = !video.muted;
    video.muted = nextMuted;
    if (!nextMuted) {
      video.volume = 1;
      video.play().catch(() => {});
    }
    setIsMuted(video.muted);
  };

  const buttonLabel = isMuted
    ? currentLang === 'mr'
      ? 'आवाज सुरू करा'
      : currentLang === 'hi'
      ? 'आवाज़ चालू करें'
      : 'Unmute'
    : currentLang === 'mr'
    ? 'आवाज बंद करा'
    : currentLang === 'hi'
    ? 'आवाज़ बंद करें'
    : 'Mute';

  const resolvedAriaLabel =
    ariaLabel ||
    (currentLang === 'mr'
      ? 'अप्पा आमचे — बहुजन विकास आघाडी चित्रफीत'
      : currentLang === 'hi'
      ? 'अप्पा आमचे — बहुजन विकास आघाडी वीडियो'
      : 'Appa Amche — Bahujan Vikas Aaghadi Video');

  return (
    <div
      ref={containerRef}
      data-testid={testId}
      className={`relative rounded-2xl overflow-hidden border-2 border-[#073997]/25 bg-[#071535] aspect-video shadow-[0_14px_34px_rgba(7,57,151,0.18)] group ${className}`}
    >
      <video
        key={src}
        ref={videoRef}
        src={src}
        autoPlay
        loop
        muted
        playsInline
        preload="metadata"
        className="w-full h-full object-cover"
        aria-label={resolvedAriaLabel}
      />

      {/* Subtle cinematic vignette to keep the single Mute/Unmute button razor-legible */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#06122E]/75 via-[#06122E]/20 to-transparent"
        aria-hidden="true"
      />

      {/* ONLY a clean, prominent Mute / Unmute button as requested */}
      <button
        type="button"
        data-testid={`${testId}-mute-toggle`}
        onClick={handleToggleMute}
        aria-pressed={!isMuted}
        aria-label={buttonLabel}
        className={`absolute bottom-3.5 right-3.5 z-10 inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-extrabold tracking-wide shadow-lg transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FFEB00] ${
          isMuted
            ? 'bg-[#FFEB00] hover:bg-[#f4e000] text-[#10285D]'
            : 'bg-[#073997] hover:bg-[#0B4BC2] text-white border border-[#FFEB00]/60'
        }`}
      >
        {isMuted ? (
          <VolumeX className="w-4 h-4 shrink-0" />
        ) : (
          <Volume2 className="w-4 h-4 shrink-0 text-[#FFEB00]" />
        )}
        <span>{buttonLabel}</span>
      </button>
    </div>
  );
};
