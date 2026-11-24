import React from 'react';
import { Compass, FileText, Landmark, MapPin, ShieldCheck } from 'lucide-react';

interface EditorialPlateProps {
  eyebrow: string;
  title: string;
  meta?: string;
  note?: string;
  variant?: 'navy' | 'slate' | 'gold';
  icon?: 'landmark' | 'document' | 'compass' | 'map' | 'shield';
  className?: string;
}

/**
 * Museum-grade typographic & architectural reference plate used wherever a slot
 * does not have its own unique verified photograph—preventing image repetition
 * or misleading generic photography.
 */
export const EditorialPlate: React.FC<EditorialPlateProps> = ({
  eyebrow,
  title,
  meta,
  note,
  variant = 'navy',
  icon = 'document',
  className = 'h-56'
}) => {
  const IconComp =
    icon === 'landmark'
      ? Landmark
      : icon === 'compass'
      ? Compass
      : icon === 'map'
      ? MapPin
      : icon === 'shield'
      ? ShieldCheck
      : FileText;

  const styles =
    variant === 'navy'
      ? {
          bg: 'bg-gradient-to-br from-[#FAF9F5] via-[#FFFFFF] to-[#F3EFE2] text-[#0A1B42]',
          eyebrow: 'text-[#0A1B42]',
          meta: 'text-slate-600',
          border: 'border-[#0A1B42]/15',
          iconBg: 'bg-[#FFF033] text-[#0A1B42] border border-[#0A1B42]/20'
        }
      : variant === 'gold'
      ? {
          bg: 'bg-gradient-to-br from-[#FFFDF2] via-[#FAF7EA] to-[#F6EFC9] text-[#0A1B42]',
          eyebrow: 'text-[#8C6A00]',
          meta: 'text-slate-700',
          border: 'border-[#D4A000]/35',
          iconBg: 'bg-[#FFF033] text-[#0A1B42] border border-[#0A1B42]/20'
        }
      : {
          bg: 'bg-gradient-to-br from-[#FAF9F5] via-[#FFFFFF] to-[#F3F4F6] text-[#0A1B42]',
          eyebrow: 'text-[#0A1B42]',
          meta: 'text-slate-600',
          border: 'border-slate-200',
          iconBg: 'bg-[#FAF9F5] text-[#0A1B42] border border-slate-200'
        };

  return (
    <div
      className={`relative w-full ${className} overflow-hidden flex flex-col justify-between p-5 sm:p-6 border ${styles.border} ${styles.bg}`}
    >
      {/* Subtle architectural topographic grid */}
      <svg
        aria-hidden="true"
        className="absolute inset-0 w-full h-full opacity-[0.09] pointer-events-none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern id="bva-plate-grid" width="28" height="28" patternUnits="userSpaceOnUse">
            <path d="M 28 0 L 0 0 0 28" fill="none" stroke="currentColor" strokeWidth="0.8" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#bva-plate-grid)" />
      </svg>

      {/* Top row */}
      <div className="relative z-10 flex items-center justify-between gap-3">
        <span className={`text-[10px] font-mono font-bold uppercase tracking-[0.2em] ${styles.eyebrow}`}>
          {eyebrow}
        </span>
        <span className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${styles.iconBg}`}>
          <IconComp className="w-4 h-4" />
        </span>
      </div>

      {/* Main editorial heading */}
      <div className="relative z-10 space-y-1.5 my-auto py-2">
        <p className="text-lg sm:text-xl font-black font-marathi leading-snug line-clamp-2">
          {title}
        </p>
        {meta && <p className={`text-xs font-mono ${styles.meta}`}>{meta}</p>}
      </div>

      {/* Bottom transparency footer */}
      {note && (
        <p className={`relative z-10 text-[11px] leading-snug pt-2.5 border-t ${styles.border} ${styles.meta}`}>
          {note}
        </p>
      )}
    </div>
  );
};
