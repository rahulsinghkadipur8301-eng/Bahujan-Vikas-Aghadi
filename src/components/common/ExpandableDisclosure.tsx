import React, { useId, useState } from 'react';
import { ChevronDown } from 'lucide-react';

interface ExpandableDisclosureProps {
  title: string;
  subtitle?: string;
  badge?: string;
  defaultOpen?: boolean;
  /**
   * When true, acts as a collapsible disclosure on mobile (< md) while remaining
   * cleanly expanded on tablet/desktop (>= md) to preserve desktop layouts.
   */
  mobileOnly?: boolean;
  className?: string;
  contentClassName?: string;
  testId?: string;
  children: React.ReactNode;
}

/**
 * Accessible, airy progressive-disclosure accordion for secondary or long-form content.
 * Meets >= 48px touch target guidelines, smooth keyboard navigation, and zero layout jitter.
 */
export const ExpandableDisclosure: React.FC<ExpandableDisclosureProps> = ({
  title,
  subtitle,
  badge,
  defaultOpen = false,
  mobileOnly = false,
  className = '',
  contentClassName = '',
  testId,
  children
}) => {
  const [open, setOpen] = useState(defaultOpen);
  const contentId = useId();

  return (
    <div
      data-testid={testId}
      className={`rounded-2xl border border-[#DCE3EE] bg-white/95 shadow-[0_2px_10px_rgba(10,27,66,0.04)] overflow-hidden ${className}`}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={contentId}
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full min-h-[52px] px-4 sm:px-5 py-3.5 text-left flex items-center justify-between gap-3 bg-[#FAF9F5]/85 hover:bg-[#FEFCE8]/75 active:bg-[#FFF033]/35 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#073997] focus-visible:ring-inset ${
          mobileOnly ? 'md:hidden' : ''
        }`}
      >
        <div className="min-w-0 flex-1 space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[14px] sm:text-[15px] font-extrabold text-[#0A1B42] font-marathi leading-snug">
              {title}
            </span>
            {badge && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#EFF4FF] text-[#073997] text-[11px] font-bold tracking-wide">
                {badge}
              </span>
            )}
          </div>
          {subtitle && (
            <p className="text-[12.5px] text-[#526075] font-marathi leading-snug">
              {subtitle}
            </p>
          )}
        </div>
        <span
          aria-hidden="true"
          className="w-9 h-9 rounded-xl bg-white border border-[#DCE3EE] flex items-center justify-center shrink-0 text-[#073997] transition-transform duration-200"
        >
          <ChevronDown
            className={`w-4 h-4 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
          />
        </span>
      </button>

      <div
        id={contentId}
        className={`${
          mobileOnly ? (open ? 'block' : 'hidden md:block') : open ? 'block' : 'hidden'
        } ${mobileOnly ? 'border-t border-[#E2E8F0]/80 md:border-t-0' : 'border-t border-[#E2E8F0]/80'} ${contentClassName}`}
      >
        {children}
      </div>
    </div>
  );
};
