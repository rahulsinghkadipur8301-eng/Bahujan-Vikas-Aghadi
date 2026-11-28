import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  ExternalLink,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX
} from 'lucide-react';
import { BVA_PUBLISHED_VIDEOS, BvaVideoRecord } from '../../data/dossier/bvaVideos';
import { Lang, t } from '../../data/dossier/types';
import { SectionHeader } from '../common/SectionHeader';
import { AmbientMotionBackdrop } from '../AmbientMotionBackdrop';
import {
  getYouTubeFallbackThumbnail,
  selectVideoTransition,
  shouldAllowMutedAutoplay
} from '../../utils/videoGalleryRules';

interface BvaVideoGalleryProps {
  currentLang: Lang;
  variant?: 'homepage' | 'media-page';
  onOpenMediaPage?: () => void;
}

interface YTPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  mute: () => void;
  unMute: () => void;
  isMuted: () => boolean;
  setVolume: (vol: number) => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  loadVideoById: (options: { videoId: string; startSeconds?: number } | string) => void;
  getPlayerState: () => number;
  destroy: () => void;
}

interface YTNamespace {
  Player: new (
    element: HTMLElement | string,
    options: {
      videoId: string;
      width?: string | number;
      height?: string | number;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: (ev: { target: YTPlayerInstance }) => void;
        onStateChange?: (ev: { data: number; target: YTPlayerInstance }) => void;
        onError?: (ev: { data: number }) => void;
      };
    }
  ) => YTPlayerInstance;
  PlayerState: {
    UNSTARTED: number;
    ENDED: number;
    PLAYING: number;
    PAUSED: number;
    BUFFERING: number;
    CUED: number;
  };
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let ytApiPromise: Promise<YTNamespace> | null = null;

function loadYouTubeIframeAPI(): Promise<YTNamespace> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('No window object'));
  }
  if (window.YT && window.YT.Player) {
    return Promise.resolve(window.YT);
  }
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise<YTNamespace>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://www.youtube.com/iframe_api"]'
    );
    const timeoutId = window.setTimeout(() => {
      reject(new Error('YouTube IFrame API load timeout'));
    }, 10000);

    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      window.clearTimeout(timeoutId);
      prevReady?.();
      if (window.YT && window.YT.Player) {
        resolve(window.YT);
      } else {
        reject(new Error('YT namespace missing after ready callback'));
      }
    };

    if (!existing) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.async = true;
      tag.onerror = () => {
        window.clearTimeout(timeoutId);
        reject(new Error('Failed to load YouTube IFrame API script'));
      };
      document.head.appendChild(tag);
    }
  });

  return ytApiPromise;
}

const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

export const BvaVideoGallery: React.FC<BvaVideoGalleryProps> = ({
  currentLang,
  variant = 'homepage',
  onOpenMediaPage
}) => {
  const sectionRef = useRef<HTMLElement>(null);
  const playerHostRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YTPlayerInstance | null>(null);
  const activeVideoRef = useRef<BvaVideoRecord>(BVA_PUBLISHED_VIDEOS[0]);

  const [selectionState, setSelectionState] = useState({
    activeVideoId: BVA_PUBLISHED_VIDEOS[0].id,
    isMuted: true,
    userManuallyPaused: false,
    embedError: false
  });
  const [isPlaying, setIsPlaying] = useState(false);
  const [playerReady, setPlayerReady] = useState(false);
  const [isInViewport, setIsInViewport] = useState(false);
  const [isTabVisible, setIsTabVisible] = useState(
    typeof document !== 'undefined' ? !document.hidden : true
  );
  const [hasActivatedPlayer, setHasActivatedPlayer] = useState(false);
  const [playerBootKey, setPlayerBootKey] = useState(0);

  const activeVideo =
    BVA_PUBLISHED_VIDEOS.find((v) => v.id === selectionState.activeVideoId) ||
    BVA_PUBLISHED_VIDEOS[0];
  activeVideoRef.current = activeVideo;

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  const saveData =
    typeof navigator !== 'undefined' &&
    Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData);

  const autoplayEligible = shouldAllowMutedAutoplay({
    isInViewport,
    isTabVisible,
    prefersReducedMotion,
    saveData,
    userManuallyPaused: selectionState.userManuallyPaused
  });

  // 1. Observe viewport visibility (pause when substantially off-screen, lazy-boot single YouTube iframe)
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setIsInViewport(true);
      setHasActivatedPlayer(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        const visible = Boolean(entry?.isIntersecting && entry.intersectionRatio >= 0.25);
        setIsInViewport(visible);
        if (entry?.isIntersecting) {
          setHasActivatedPlayer(true);
        }
      },
      { threshold: [0, 0.25, 0.5] }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // 2. Observe browser tab visibility (pause playback when tab is hidden)
  useEffect(() => {
    const onVisibility = () => setIsTabVisible(!document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  // 3. Initialize ONE official YouTube IFrame Player API instance (never 6 simultaneously)
  useEffect(() => {
    if (!hasActivatedPlayer || !playerHostRef.current) return;
    let cancelled = false;

    const bootPlayer = async () => {
      try {
        const YT = await loadYouTubeIframeAPI();
        if (cancelled || !playerHostRef.current) return;

        // Clean mount target for the single player iframe
        const mountDiv = document.createElement('div');
        mountDiv.className = 'w-full h-full';
        playerHostRef.current.innerHTML = '';
        playerHostRef.current.appendChild(mountDiv);

        const initialVideoId = activeVideoRef.current.youtubeId;
        const player = new YT.Player(mountDiv, {
          videoId: initialVideoId,
          width: '100%',
          height: '100%',
          playerVars: {
            autoplay: 0,
            mute: 1,
            loop: 1,
            playlist: initialVideoId,
            controls: 1,
            rel: 0,
            modestbranding: 1,
            playsinline: 1,
            enablejsapi: 1,
            origin: window.location.origin
          },
          events: {
            onReady: (ev) => {
              if (cancelled) return;
              const p = ev.target;
              playerRef.current = p;
              p.mute();
              setPlayerReady(true);
              setSelectionState((prev) => ({ ...prev, isMuted: true, embedError: false }));

              // Ensure proper iframe accessibility title & permissions
              const iframe = playerHostRef.current?.querySelector('iframe');
              if (iframe) {
                iframe.setAttribute('title', activeVideoRef.current.officialTitle);
                iframe.setAttribute(
                  'allow',
                  'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share'
                );
                iframe.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
                iframe.style.width = '100%';
                iframe.style.height = '100%';
                iframe.style.border = '0';
              }
            },
            onStateChange: (ev) => {
              if (cancelled) return;
              const state = ev.data;
              if (state === YT.PlayerState.ENDED) {
                // Seamless single-video loop without recreating the iframe or showing related suggestions
                try {
                  ev.target.seekTo(0, true);
                  ev.target.playVideo();
                } catch {
                  // ignore seek error
                }
                return;
              }
              if (state === YT.PlayerState.PLAYING) {
                setIsPlaying(true);
                // Sync real mute state from the actual player
                try {
                  const realMuted = ev.target.isMuted();
                  setSelectionState((prev) =>
                    prev.isMuted === realMuted ? prev : { ...prev, isMuted: realMuted }
                  );
                } catch {
                  // ignore
                }
              } else if (state === YT.PlayerState.PAUSED || state === YT.PlayerState.CUED) {
                setIsPlaying(false);
              }
            },
            onError: () => {
              if (cancelled) return;
              try {
                playerRef.current?.destroy();
              } catch {
                // ignore destroy error
              }
              playerRef.current = null;
              if (playerHostRef.current) {
                playerHostRef.current.innerHTML = '';
              }
              setPlayerReady(false);
              setIsPlaying(false);
              setSelectionState((prev) => ({ ...prev, embedError: true }));
            }
          }
        });
        playerRef.current = player;
      } catch {
        if (!cancelled) {
          if (playerHostRef.current) {
            playerHostRef.current.innerHTML = '';
          }
          setPlayerReady(false);
          setSelectionState((prev) => ({ ...prev, embedError: true }));
        }
      }
    };

    bootPlayer();

    return () => {
      cancelled = true;
      try {
        playerRef.current?.destroy();
      } catch {
        // ignore destroy error
      }
      playerRef.current = null;
      if (playerHostRef.current) {
        playerHostRef.current.innerHTML = '';
      }
      setPlayerReady(false);
    };
  }, [hasActivatedPlayer, playerBootKey]);

  // 4. Auto-play (muted) when eligible and pause cleanly when off-screen or tab hidden
  useEffect(() => {
    const player = playerRef.current;
    if (!player || !playerReady || selectionState.embedError) return;

    try {
      if (autoplayEligible) {
        if (selectionState.isMuted) {
          player.mute();
        }
        player.playVideo();
      } else {
        player.pauseVideo();
      }
    } catch {
      // Browser autoplay restriction handled via visible Play fallback
    }
  }, [autoplayEligible, playerReady, selectionState.embedError]);

  // 5. Switch video cleanly inside the existing YouTube player without recreating the iframe
  const handleSelectVideo = (video: BvaVideoRecord) => {
    const wasInError = selectionState.embedError;
    const nextState = selectVideoTransition(selectionState, video.id);
    activeVideoRef.current = video;
    setSelectionState(nextState);

    const player = playerRef.current;
    if (!wasInError && player && playerReady) {
      try {
        player.mute();
        player.loadVideoById({ videoId: video.youtubeId, startSeconds: 0 });
        const iframe = playerHostRef.current?.querySelector('iframe');
        if (iframe) iframe.setAttribute('title', video.officialTitle);
      } catch {
        if (playerHostRef.current) playerHostRef.current.innerHTML = '';
        setPlayerReady(false);
        setSelectionState((prev) => ({ ...prev, embedError: true }));
      }
    } else {
      setHasActivatedPlayer(true);
      setPlayerBootKey((k) => k + 1);
    }
  };

  // 6. Real-state Mute / Unmute user gesture control
  const handleToggleMute = () => {
    const player = playerRef.current;
    if (!player || !playerReady) return;

    try {
      const currentlyMuted = player.isMuted();
      if (currentlyMuted) {
        player.unMute();
        player.setVolume(100);
        if (!isPlaying) {
          player.playVideo();
        }
      } else {
        player.mute();
      }

      // Always verify actual underlying player mute state rather than pretending
      window.setTimeout(() => {
        try {
          const verifiedMuted = playerRef.current?.isMuted() ?? true;
          setSelectionState((prev) => ({
            ...prev,
            isMuted: verifiedMuted,
            userManuallyPaused: false
          }));
        } catch {
          // ignore
        }
      }, 60);
    } catch {
      // ignore player error
    }
  };

  const handleTogglePlayPause = () => {
    const player = playerRef.current;
    if (!player || !playerReady) {
      setHasActivatedPlayer(true);
      return;
    }

    try {
      if (isPlaying) {
        player.pauseVideo();
        setSelectionState((prev) => ({ ...prev, userManuallyPaused: true }));
      } else {
        player.playVideo();
        setSelectionState((prev) => ({ ...prev, userManuallyPaused: false }));
      }
    } catch {
      // ignore
    }
  };

  const handleRetryEmbed = () => {
    setSelectionState((prev) => ({ ...prev, embedError: false, isMuted: true }));
    setHasActivatedPlayer(true);
    setPlayerBootKey((k) => k + 1);
  };

  const sectionEyebrow =
    variant === 'homepage'
      ? currentLang === 'mr'
        ? 'BVA ON SCREEN · बहुजन विकास आघाडी — चित्रफीत संग्रह'
        : currentLang === 'hi'
        ? 'BVA ON SCREEN · बहुजन विकास आघाडी — वीडियो संग्रह'
        : 'BVA ON SCREEN · OFFICIAL @BVAUPDATES EXHIBITION'
      : currentLang === 'mr'
      ? 'BVA VIDEO GALLERY · बहुजन विकास आघाडी — व्हिडिओ संग्रह'
      : currentLang === 'hi'
      ? 'BVA VIDEO GALLERY · बहुजन विकास आघाडी — वीडियो संग्रह'
      : 'BVA VIDEO GALLERY · OFFICIAL @BVAUPDATES CHANNEL';

  const sectionHeading =
    variant === 'homepage'
      ? currentLang === 'mr'
        ? 'बहुजन विकास आघाडी — चित्रफीत संग्रह'
        : currentLang === 'hi'
        ? 'बहुजन विकास आघाडी — चित्रफीत संग्रह'
        : 'BVA On Screen — Regional Video Showcase'
      : currentLang === 'mr'
      ? 'बहुजन विकास आघाडी — व्हिडिओ संग्रह'
      : currentLang === 'hi'
      ? 'बहुजन विकास आघाडी — वीडियो संग्रह'
      : 'BVA Video Gallery';

  const sectionSubtitle =
    currentLang === 'mr'
      ? 'पाणीपुरवठा, पर्यावरण, वाहतूक, रस्ते व उड्डाणपूल, कला-क्रीडा आणि आरोग्य सेवांवरील बहुजन विकास आघाडीने प्रकाशित केलेल्या सहा निवडक चित्रफिती पहा.'
      : currentLang === 'hi'
      ? 'क्षेत्रीय जलापूर्ति, पर्यावरण पहल, परिवहन, सड़कों, कला-क्रीडा और स्वास्थ्य सेवाओं पर बहुजन विकास आघाडी द्वारा प्रकाशित छह वीडियो देखें।'
      : 'Explore published videos about regional water infrastructure, environmental initiatives, transport, roads, Kala-Krida and healthcare.';

  const muteLabel = selectionState.isMuted
    ? currentLang === 'mr'
      ? 'आवाज सुरू करा (UNMUTE)'
      : currentLang === 'hi'
      ? 'आवाज़ चालू करें (UNMUTE)'
      : 'UNMUTE'
    : currentLang === 'mr'
    ? 'आवाज बंद करा (MUTE)'
    : currentLang === 'hi'
    ? 'आवाज़ बंद करें (MUTE)'
    : 'MUTE';

  return (
    <section
      ref={sectionRef}
      id={variant === 'homepage' ? 'home-videos' : 'bva-video-gallery'}
      data-testid="bva-video-gallery"
      className="bva-section scroll-mt-24 bg-[#FAF9F5]/26 text-[#0A1B42]"
    >
      <AmbientMotionBackdrop variant="warm" />

      <div className="bva-container relative z-10 space-y-6">
        {/* Unified Centered Animated Section Header */}
        <SectionHeader
          eyebrow={sectionEyebrow}
          title={sectionHeading}
          summary={sectionSubtitle}
        />

        {/* Main Exhibition Grid: Equal Top & Bottom Level Alignment (items-stretch) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-7 items-stretch">
          {/* LEFT 65%: Featured Cinematic Player */}
          <motion.div
            initial={{ opacity: 0, scale: 0.985 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.55, ease: EASE_OUT_EXPO }}
            className="lg:col-span-8 h-full flex flex-col rounded-3xl overflow-hidden bg-white border border-[#0A1B42]/14 shadow-[0_18px_46px_rgba(10,27,66,0.08)]"
          >
            {/* 16:9 Cinema Frame */}
            <div className="relative w-full aspect-video bg-slate-950 overflow-hidden">
              {/* Single Mounted YouTube IFrame API Stage */}
              <div
                key="yt-player-stage"
                data-testid="featured-youtube-player"
                data-active-youtube-id={activeVideo.youtubeId}
                data-is-muted={selectionState.isMuted ? 'true' : 'false'}
                data-is-playing={isPlaying ? 'true' : 'false'}
                data-embed-error={selectionState.embedError ? 'true' : 'false'}
                className={
                  selectionState.embedError
                    ? 'hidden'
                    : 'absolute inset-0 w-full h-full'
                }
              >
                <div ref={playerHostRef} className="w-full h-full" />

                {/* Pre-ready Authentic Thumbnail Poster */}
                {!playerReady && (
                  <div className="absolute inset-0 z-10 flex items-center justify-center bg-slate-950">
                    <img
                      src={activeVideo.thumbnailUrl}
                      onError={(e) => {
                        e.currentTarget.src = getYouTubeFallbackThumbnail(activeVideo.youtubeId);
                      }}
                      alt={activeVideo.officialTitle}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover opacity-80"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                    <button
                      type="button"
                      onClick={() => setHasActivatedPlayer(true)}
                      className="relative z-10 w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-[#FFF033] text-[#0A1B42] ring-2 ring-[#0A1B42] flex items-center justify-center shadow-2xl hover:scale-105 transition-transform cursor-pointer"
                      aria-label={`Play ${activeVideo.officialTitle}`}
                    >
                      <Play className="w-6 h-6 sm:w-7 sm:h-7 fill-current ml-0.5" />
                    </button>
                  </div>
                )}

                {/* Top-Right Prominent Floating MUTE / UNMUTE Control */}
                <div className="absolute top-3 right-3 sm:top-3.5 sm:right-3.5 z-20 flex items-center gap-2">
                  <button
                    type="button"
                    data-testid="video-mute-toggle"
                    onClick={handleToggleMute}
                    disabled={!playerReady}
                    aria-pressed={!selectionState.isMuted}
                    aria-label={muteLabel}
                    className={`inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 sm:py-2.5 min-h-[40px] rounded-xl text-xs font-extrabold tracking-wider shadow-lg transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FFF033] ${
                      selectionState.isMuted
                        ? 'bg-[#FFF033] hover:bg-[#f2e200] text-[#0A1B42] ring-1 ring-[#0A1B42]/40'
                        : 'bg-white hover:bg-[#FAF9F5] text-[#0A1B42] border border-[#0A1B42]/25'
                    } disabled:opacity-60`}
                  >
                    {selectionState.isMuted ? (
                      <VolumeX className="w-4 h-4 shrink-0" />
                    ) : (
                      <Volume2 className="w-4 h-4 shrink-0 text-[#073997]" />
                    )}
                    <span className="whitespace-nowrap">{muteLabel}</span>
                  </button>
                </div>
              </div>

              {/* Graceful Embed Error Fallback */}
              {selectionState.embedError && (
                <div
                  key="yt-embed-fallback"
                  data-testid="video-embed-fallback"
                  className="absolute inset-0 z-30 flex flex-col items-center justify-center text-center p-4 sm:p-6 bg-slate-900"
                >
                  <img
                    src={activeVideo.fallbackThumbnailUrl}
                    alt={activeVideo.officialTitle}
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover opacity-20 pointer-events-none"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/65 to-black/80 pointer-events-none" />
                  <div className="relative z-10 max-w-md w-full flex flex-col items-center gap-2 sm:gap-3.5 px-2">
                    <AlertCircle className="w-6 h-6 sm:w-9 sm:h-9 text-[#FFF033] shrink-0" />
                    <h3 className="text-xs sm:text-lg font-black text-white font-marathi leading-snug line-clamp-2">
                      {activeVideo.officialTitle}
                    </h3>
                    <p className="hidden sm:block text-xs text-slate-200 leading-relaxed">
                      {currentLang === 'mr'
                        ? 'थेट YouTube प्लेयर लोड होण्यास अडथळा आला. आपण पुन्हा प्रयत्न करू शकता किंवा थेट YouTube वर पाहू शकता.'
                        : currentLang === 'hi'
                        ? 'YouTube प्लेयर लोड नहीं हो सका। आप पुनः प्रयास कर सकते हैं या सीधे YouTube पर देख सकते हैं।'
                        : 'The embedded YouTube player could not load in this browser context. Retry or watch directly on YouTube.'}
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 pt-0.5">
                      <button
                        type="button"
                        onClick={handleRetryEmbed}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold cursor-pointer transition-colors"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>{currentLang === 'mr' ? 'पुन्हा प्रयत्न करा' : 'Retry Player'}</span>
                      </button>
                      <a
                        href={activeVideo.youtubeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FFF033] hover:bg-[#f2e200] text-[#0A1B42] text-xs font-extrabold transition-colors"
                      >
                        <span>Watch on YouTube</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Featured Video Metadata & Stable Accessible Controls Bar (Clean Light Surface) */}
            <div className="p-5 sm:p-6 bg-white border-t border-[#E2E8F0] flex-1 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono text-[#526075]">
                  <span className="font-extrabold text-[#073997]">
                    0{activeVideo.order} / 0{BVA_PUBLISHED_VIDEOS.length}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{t(activeVideo.categoryLabel, currentLang)}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{activeVideo.duration}</span>
                  <span aria-hidden="true">·</span>
                  <span>BVA-Published ({activeVideo.channelHandle})</span>
                </div>

                <h3
                  data-testid="featured-video-title"
                  className="text-lg sm:text-xl font-black text-[#0A1B42] font-marathi leading-snug"
                >
                  {activeVideo.officialTitle}
                </h3>

                <p className="bva-body-text">
                  {currentLang === 'mr'
                    ? t(activeVideo.summary, 'mr')
                    : `${t(activeVideo.localizedSubtitle, currentLang)} — ${t(
                        activeVideo.summary,
                        currentLang
                      )}`}
                </p>
              </div>

              <div className="pt-3 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    data-testid="video-play-toggle"
                    onClick={handleTogglePlayPause}
                    className="inline-flex items-center gap-2 px-4 py-2 min-h-[42px] rounded-xl bg-[#FFF033] hover:bg-[#f2e200] border border-[#0A1B42]/25 text-[#0A1B42] text-xs font-extrabold cursor-pointer transition-colors"
                  >
                    {isPlaying ? (
                      <>
                        <Pause className="w-3.5 h-3.5 text-[#0A1B42]" />
                        <span>
                          {currentLang === 'mr'
                            ? 'थांबवा'
                            : currentLang === 'hi'
                            ? 'रोकें'
                            : 'Pause'}
                        </span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5 text-[#0A1B42] fill-current" />
                        <span>
                          {currentLang === 'mr'
                            ? 'चालवा'
                            : currentLang === 'hi'
                            ? 'चलाएं'
                            : 'Play Video'}
                        </span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleToggleMute}
                    disabled={!playerReady}
                    className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[42px] rounded-xl bg-[#FAF9F5] hover:bg-white border border-[#E2E8F0] text-[#0A1B42] text-xs font-bold cursor-pointer transition-colors disabled:opacity-50"
                  >
                    {selectionState.isMuted ? (
                      <VolumeX className="w-3.5 h-3.5 text-[#073997]" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5 text-[#073997]" />
                    )}
                    <span>{selectionState.isMuted ? 'UNMUTE' : 'MUTE'}</span>
                  </button>
                </div>

                <a
                  href={activeVideo.youtubeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#073997] hover:text-[#0A1B42] hover:underline"
                >
                  <span>
                    {currentLang === 'mr'
                      ? 'YouTube वर मूळ व्हिडिओ पहा'
                      : currentLang === 'hi'
                      ? 'YouTube पर मूल वीडियो देखें'
                      : 'Open Original on YouTube'}
                  </span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </motion.div>

          {/* RIGHT 35%: Equal-Height Light Gallery Playlist Panel */}
          <div className="lg:col-span-4 h-full flex flex-col min-w-0 rounded-3xl bg-white border border-[#0A1B42]/14 p-4 sm:p-5 shadow-[0_14px_36px_rgba(10,27,66,0.06)]">
            <div className="flex items-center justify-between mb-3.5 pb-2.5 border-b border-[#E2E8F0]">
              <p className="text-xs font-mono font-extrabold uppercase tracking-wider text-[#073997]">
                {currentLang === 'mr'
                  ? `सहा प्रकाशित चित्रफिती (${BVA_PUBLISHED_VIDEOS.length})`
                  : currentLang === 'hi'
                  ? `छह प्रकाशित वीडियो (${BVA_PUBLISHED_VIDEOS.length})`
                  : `Playlist · ${BVA_PUBLISHED_VIDEOS.length} BVA Videos`}
              </p>
              <span className="text-[11px] font-mono text-[#526075]">
                {currentLang === 'mr' ? 'निवडून पहा' : 'Select to Play'}
              </span>
            </div>

            <div
              role="listbox"
              aria-label="BVA Video Selection"
              className="flex lg:flex-col flex-1 justify-between gap-2.5 overflow-x-auto lg:overflow-x-hidden lg:overflow-y-auto pb-2 lg:pb-0 snap-x snap-mandatory lg:snap-none"
            >
              {BVA_PUBLISHED_VIDEOS.map((video, idx) => {
                const isSelected = video.id === activeVideo.id;
                return (
                  <motion.button
                    key={video.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    data-testid={`video-card-${video.order}`}
                    initial={{ opacity: 0, y: 10 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.15 }}
                    transition={{ duration: 0.35, delay: Math.min(idx * 0.05, 0.25) }}
                    onClick={() => handleSelectVideo(video)}
                    className={`group text-left shrink-0 w-[265px] sm:w-[290px] lg:w-full snap-start rounded-2xl p-2.5 flex flex-col sm:flex-row lg:flex-row gap-3 items-stretch transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#FEFCE8] border-2 border-[#0A1B42] shadow-sm'
                        : 'bg-[#FAF9F5] hover:bg-white border border-[#E2E8F0] hover:border-[#0A1B42]/45'
                    }`}
                  >
                    {/* Authentic Unique YouTube Thumbnail */}
                    <div className="relative w-full sm:w-[116px] lg:w-[120px] aspect-video rounded-xl overflow-hidden bg-slate-900 shrink-0">
                      <img
                        src={video.thumbnailUrl}
                        onError={(e) => {
                          e.currentTarget.src = getYouTubeFallbackThumbnail(video.youtubeId);
                        }}
                        alt={video.officialTitle}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent" />
                      <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/80 text-[10px] font-mono font-bold text-white tabular-nums">
                        {video.duration}
                      </span>
                      {isSelected && (
                        <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-[#FFF033] text-[#0A1B42] text-[9px] font-mono font-black uppercase">
                          {currentLang === 'mr' ? 'सुरू' : 'ACTIVE'}
                        </span>
                      )}
                    </div>

                    {/* Video Title & Category */}
                    <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5 gap-1">
                      <div className="space-y-0.5">
                        <p className="text-[10px] font-mono font-bold uppercase tracking-wider truncate text-[#073997]">
                          0{video.order} · {t(video.categoryLabel, currentLang)}
                        </p>
                        <h4 className="text-xs sm:text-[13px] font-extrabold text-[#0A1B42] font-marathi leading-snug line-clamp-2">
                          {video.officialTitle}
                        </h4>
                      </div>
                      <p className="text-[11px] text-[#526075] line-clamp-1">
                        {t(video.localizedSubtitle, currentLang)}
                      </p>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Truthful Editorial Publisher Disclaimer */}
        <p className="text-xs text-[#526075] leading-relaxed pt-3 border-t border-[#E2E8F0] text-center max-w-4xl mx-auto">
          {currentLang === 'mr'
            ? 'सूचना: वरील सर्व सहा चित्रफिती बहुजन विकास आघाडीच्या अधिकृत YouTube वाहिनीवर (@bvaupdates) प्रकाशित करण्यात आल्या आहेत. त्यांतील सादरीकरण व दावे संबंधित प्रकाशकाचे असून स्वतंत्र शासकीय प्रमाणपत्र असल्याशिवाय त्यांना स्वतंत्र प्रमाणित तथ्य मानू नये.'
            : currentLang === 'hi'
            ? 'नोट: उपरोक्त सभी छह वीडियो बहुजन विकास आघाडी के आधिकारिक YouTube चैनल (@bvaupdates) पर प्रकाशित हैं। इनमें किए गए दावे प्रकाशक के हैं और स्वतंत्र दस्तावेज़ों के बिना उन्हें स्वतंत्र रूप से स्थापित तथ्य न माना जाए।'
            : 'Source Notice: All six videos are BVA-published uploads embedded directly from the publisher channel (@bvaupdates). Statements and claims presented in party videos are attributed to the publisher and are not treated as independently verified facts without separate supporting documentation.'}
        </p>
      </div>
    </section>
  );
};
