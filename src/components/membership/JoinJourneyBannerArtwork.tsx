import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import type { Lang } from '../../data/dossier/types';
import {
  JOIN_JOURNEY_BANNER_DIMENSIONS,
  JOIN_JOURNEY_BANNER_IMAGE_SRC,
  JOIN_JOURNEY_BUTTON_HOTSPOT
} from '../../utils/membershipBannerRules';

interface JoinJourneyBannerArtworkProps {
  currentLang: Lang;
  onJoinClick: () => void;
  contextLabel: 'modal' | 'bottom';
  priority?: boolean;
}

export const JoinJourneyBannerArtwork: React.FC<JoinJourneyBannerArtworkProps> = ({
  currentLang,
  onJoinClick,
  contextLabel,
  priority = false
}) => {
  const [imageError, setImageError] = useState(false);

  const joinAccessibleLabel =
    contextLabel === 'modal'
      ? currentLang === 'mr'
        ? 'बविआ मध्ये सामील व्हा — सदस्यत्व नोंदणी उघडा'
        : currentLang === 'hi'
        ? 'बविआ से जुड़ें — सदस्यता पंजीकरण खोलें'
        : 'Join BVA — Go to Membership Page'
      : currentLang === 'mr'
      ? 'बविआ मध्ये सामील व्हा — सदस्यत्व विभागात जा'
      : currentLang === 'hi'
      ? 'बविआ से जुड़ें — सदस्यता अनुभाग पर जाएं'
      : 'Join BVA — Open Membership Section';

  const mobileCtaText =
    currentLang === 'mr'
      ? 'बविआ मध्ये सामील व्हा (Join BVA)'
      : currentLang === 'hi'
      ? 'बविआ से जुड़ें (Join BVA)'
      : 'Join BVA — Become a Member';

  return (
    <div className="w-full overflow-hidden">
      {!imageError ? (
        <div
          className="relative w-full bg-[#FAF3DE]"
          style={{
            aspectRatio: `${JOIN_JOURNEY_BANNER_DIMENSIONS.width} / ${JOIN_JOURNEY_BANNER_DIMENSIONS.height}`
          }}
        >
          <img
            src={JOIN_JOURNEY_BANNER_IMAGE_SRC}
            alt="Join the Journey — Join BVA Vasai-Virar Membership Card Banner"
            width={JOIN_JOURNEY_BANNER_DIMENSIONS.width}
            height={JOIN_JOURNEY_BANNER_DIMENSIONS.height}
            loading={priority ? 'eager' : 'lazy'}
            decoding={priority ? 'sync' : 'async'}
            referrerPolicy="no-referrer"
            onError={() => setImageError(true)}
            className="w-full h-full object-cover block select-none"
          />

          {/* Precision interactive overlay aligned directly onto the yellow "Join BVA" button in the artwork with motion glow */}
          <button
            type="button"
            data-testid={`join-journey-cta-${contextLabel}`}
            aria-label={joinAccessibleLabel}
            onClick={onJoinClick}
            style={{
              left: `${JOIN_JOURNEY_BUTTON_HOTSPOT.leftPct}%`,
              top: `${JOIN_JOURNEY_BUTTON_HOTSPOT.topPct}%`,
              width: `${JOIN_JOURNEY_BUTTON_HOTSPOT.widthPct}%`,
              height: `${JOIN_JOURNEY_BUTTON_HOTSPOT.heightPct}%`
            }}
            className="bva-join-glow-btn group absolute rounded-[14%] cursor-pointer bg-transparent hover:bg-[#FFF033]/15 active:bg-[#0A1B42]/10 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#0A1B42] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAF3DE] transition-colors duration-150"
          >
            {/* Expanding golden halo ring */}
            <span
              aria-hidden="true"
              className="bva-join-glow-ring absolute inset-0 rounded-[inherit]"
            />
            {/* Clipped sweeping light beam across the Join BVA button */}
            <span
              aria-hidden="true"
              className="absolute inset-0 overflow-hidden rounded-[inherit] pointer-events-none"
            >
              <span className="bva-join-glow-shimmer absolute inset-y-0 left-0 w-[55%]" />
            </span>
            <span className="sr-only">{joinAccessibleLabel}</span>
          </button>
        </div>
      ) : (
        <div className="w-full px-6 py-10 sm:px-10 sm:py-12 bg-gradient-to-br from-[#FAF6E8] via-[#FFFDF7] to-[#F3E6BE] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#073997]">
              Bahujan Vikas Aaghadi · Vasai–Virar
            </p>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-[#0A1B42] font-display">
              JOIN THE JOURNEY — Join BVA Vasai-Virar
            </h2>
            <p className="text-sm sm:text-base text-[#334155]">
              Help build a cleaner, safer and stronger Vasai-Virar. Become a member of your local
              BVA team.
            </p>
          </div>
          <button
            type="button"
            data-testid={`join-journey-cta-${contextLabel}`}
            onClick={onJoinClick}
            className="bva-join-glow-btn relative inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[46px] rounded-xl bg-[#FFF033] hover:bg-[#f2e200] text-[#0A1B42] font-extrabold text-sm border border-[#0A1B42]/20 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <span
              aria-hidden="true"
              className="bva-join-glow-ring absolute inset-0 rounded-[inherit]"
            />
            <span
              aria-hidden="true"
              className="absolute inset-0 overflow-hidden rounded-[inherit] pointer-events-none"
            >
              <span className="bva-join-glow-shimmer absolute inset-y-0 left-0 w-[55%]" />
            </span>
            <span className="relative z-10">Join BVA</span>
            <ArrowRight className="relative z-10 w-4 h-4" />
          </button>
        </div>
      )}

      {/* Thumb-friendly mobile CTA strip (<640px) so tapping Join BVA on small phones exceeds 44px touch target */}
      {!imageError && (
        <div className="sm:hidden bg-[#FAF6E8] border-t border-[#E6D9B2] px-4 py-3.5 flex items-center justify-center">
          <button
            type="button"
            data-testid={`join-journey-mobile-cta-${contextLabel}`}
            onClick={onJoinClick}
            className="bva-join-glow-btn relative w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-[#FFF033] active:bg-[#f2e200] text-[#0A1B42] font-extrabold text-sm border border-[#0A1B42]/20 transition-colors cursor-pointer"
          >
            <span
              aria-hidden="true"
              className="bva-join-glow-ring absolute inset-0 rounded-[inherit]"
            />
            <span
              aria-hidden="true"
              className="absolute inset-0 overflow-hidden rounded-[inherit] pointer-events-none"
            >
              <span className="bva-join-glow-shimmer absolute inset-y-0 left-0 w-[55%]" />
            </span>
            <span className="relative z-10">{mobileCtaText}</span>
            <ArrowRight className="relative z-10 w-4 h-4 shrink-0" />
          </button>
        </div>
      )}
    </div>
  );
};
