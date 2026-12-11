import React from 'react';
import type { Lang } from '../../data/dossier/types';
import { JoinJourneyBannerArtwork } from './JoinJourneyBannerArtwork';

interface JoinJourneyBottomBannerProps {
  currentLang: Lang;
  onJoinClick: () => void;
}

export const JoinJourneyBottomBanner: React.FC<JoinJourneyBottomBannerProps> = ({
  currentLang,
  onJoinClick
}) => {
  return (
    <section
      id="join-journey-banner"
      data-testid="join-journey-bottom-section"
      aria-label="Join the Journey — BVA Membership Banner"
      className="relative z-10 w-full bg-[#FAF9F5]/88 backdrop-blur-[2px] py-8 sm:py-12"
    >
      <div className="bva-container">
        <div className="rounded-2xl sm:rounded-3xl overflow-hidden border border-[#D4A000]/35 shadow-[0_18px_46px_rgba(10,27,66,0.10)] bg-[#FAF3DE]">
          <JoinJourneyBannerArtwork
            currentLang={currentLang}
            onJoinClick={onJoinClick}
            contextLabel="bottom"
            priority={false}
          />
        </div>
      </div>
    </section>
  );
};
