import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import type { Lang } from '../../data/dossier/types';
import { JoinJourneyBannerArtwork } from './JoinJourneyBannerArtwork';

interface MembershipEntranceModalProps {
  open: boolean;
  currentLang: Lang;
  onClose: () => void;
  onJoinClick: () => void;
}

export const MembershipEntranceModal: React.FC<MembershipEntranceModalProps> = ({
  open,
  currentLang,
  onClose,
  onJoinClick
}) => {
  // Close on Escape key and lock background body scrolling while modal is open
  useEffect(() => {
    if (!open || typeof window === 'undefined') return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const closeLabel =
    currentLang === 'mr'
      ? 'सदस्यत्व बॅनर बंद करा'
      : currentLang === 'hi'
      ? 'सदस्यता बैनर बंद करें'
      : 'Close membership banner';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Join the Journey — BVA Membership"
      data-testid="membership-entrance-modal"
      onClick={onClose}
      className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6 md:p-8 bg-[#0A1B42]/75 backdrop-blur-sm"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="relative w-full max-w-[1040px] rounded-2xl sm:rounded-3xl overflow-hidden bg-[#FAF3DE] border border-[#D4A000]/45 shadow-[0_28px_70px_rgba(8,21,51,0.45)]"
      >
        {/* Prominent accessible Cross (X) close button */}
        <button
          type="button"
          data-testid="membership-entrance-close"
          aria-label={closeLabel}
          onClick={onClose}
          className="absolute top-2.5 right-2.5 sm:top-4 sm:right-4 z-20 inline-flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#0A1B42]/90 hover:bg-[#0A1B42] text-white border-2 border-white/85 shadow-lg transition-transform duration-150 hover:scale-105 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FFF033] cursor-pointer"
        >
          <X className="w-5 h-5" strokeWidth={2.5} aria-hidden="true" />
        </button>

        <JoinJourneyBannerArtwork
          currentLang={currentLang}
          onJoinClick={onJoinClick}
          contextLabel="modal"
          priority={true}
        />
      </div>
    </div>
  );
};
