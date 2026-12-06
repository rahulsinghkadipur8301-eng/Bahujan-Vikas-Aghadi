import React from 'react';
import { motion } from 'motion/react';

const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

interface SectionHeaderProps {
  eyebrow: string;
  title: string;
  summary?: string;
  as?: 'h1' | 'h2';
  children?: React.ReactNode;
  className?: string;
}

/**
 * Unified, Centered & Animated Section Header used across EVERY Homepage Section and Sub-Page.
 * Guarantees:
 * - Identical centered title size (.bva-section-title) everywhere
 * - Identical centered summary size (.bva-section-summary) everywhere
 * - Smooth Framer Motion entrance + expanding dark-blue / #FFF033 gold rule
 */
export const SectionHeader: React.FC<SectionHeaderProps> = ({
  eyebrow,
  title,
  summary,
  as = 'h2',
  children,
  className = ''
}) => {
  const HeadingTag = as;

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: false, amount: 0.2 }}
      transition={{ duration: 0.52, ease: EASE_OUT_EXPO }}
      className={`w-full max-w-4xl mx-auto text-center flex flex-col items-center space-y-3 px-4 sm:px-6 pt-3.5 pb-6 sm:pb-7 rounded-2xl bg-white/76 backdrop-blur-[6px] ${className}`}
    >
      {/* Centered Eyebrow with Subtle Flanking Hairlines */}
      <div className="inline-flex items-center justify-center gap-3">
        <span
          aria-hidden="true"
          className="hidden sm:block w-8 h-[1.5px] bg-gradient-to-r from-transparent to-[#D4A000]"
        />
        <p className="bva-section-eyebrow font-marathi">{eyebrow}</p>
        <span
          aria-hidden="true"
          className="hidden sm:block w-8 h-[1.5px] bg-gradient-to-l from-transparent to-[#D4A000]"
        />
      </div>

      {/* Unified Animated Centered Heading */}
      <motion.div
        initial={{ opacity: 0, y: 12, scale: 0.985 }}
        whileInView={{ opacity: 1, y: 0, scale: 1 }}
        viewport={{ once: false, amount: 0.25 }}
        transition={{ duration: 0.56, delay: 0.05, ease: EASE_OUT_EXPO }}
      >
        <HeadingTag
          data-bva-section-title="true"
          className="bva-section-title font-marathi"
        >
          {title}
        </HeadingTag>
      </motion.div>

      {/* Animated Expanding Brand Rule (#0A1B42 + #FFF033 Gold Accent) */}
      <motion.div
        aria-hidden="true"
        initial={{ scaleX: 0, opacity: 0 }}
        whileInView={{ scaleX: 1, opacity: 1 }}
        viewport={{ once: false, amount: 0.25 }}
        transition={{ duration: 0.65, delay: 0.12, ease: EASE_OUT_EXPO }}
        className="flex items-center justify-center gap-1.5 pt-0.5"
      >
        <span className="w-10 h-[2.5px] rounded-full bg-[#0A1B42]" />
        <span className="w-6 h-[3.5px] rounded-full bg-[#FFF033] ring-1 ring-[#0A1B42]/40" />
        <span className="w-10 h-[2.5px] rounded-full bg-[#0A1B42]" />
      </motion.div>

      {/* Unified Centered Summary */}
      {summary && (
        <motion.p
          data-bva-section-summary="true"
          initial={{ opacity: 0, y: 8 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: false, amount: 0.2 }}
          transition={{ duration: 0.5, delay: 0.14, ease: EASE_OUT_EXPO }}
          className="bva-section-summary font-marathi"
        >
          {summary}
        </motion.p>
      )}

      {/* Optional Centered Action Row / Filter Controls */}
      {children && (
        <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
          {children}
        </div>
      )}
    </motion.div>
  );
};
