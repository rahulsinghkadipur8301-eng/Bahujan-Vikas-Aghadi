import React from 'react';
import { MotionValue, motion } from 'motion/react';

interface HeroAtmosphereProps {
  lightY: MotionValue<number>;
  contourY: MotionValue<number>;
  bgOpacity: MotionValue<number>;
  reducedMotion: boolean;
}

/**
 * Minimalist 5-Layer Hero Background Atmosphere:
 * 1. Warm ivory base (#FAF9F3) with ultra-subtle warm-yellow corner warmth (zero neon, zero dark wash)
 * 2. Soft blue-grey + muted gold atmospheric contrast field behind the central photograph
 *    so white clothing separates gracefully from the pale canvas without cutout halos or heavy shadows
 * 3. Fine decorative royal-blue topographic/geographic contour lines moving subtly on scroll
 */
export const HeroAtmosphere: React.FC<HeroAtmosphereProps> = ({
  lightY,
  contourY,
  bgOpacity,
  reducedMotion
}) => {
  return (
    <motion.div
      aria-hidden="true"
      style={reducedMotion ? undefined : { opacity: bgOpacity }}
      className="absolute inset-0 z-0 overflow-hidden pointer-events-none select-none"
    >
      {/* Layer 1: Translucent sunlit ambient corner warmth (allows persistent 3D glass arc to curve behind portrait) */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(62% 58% at 14% 14%, rgba(255, 240, 51, 0.085) 0%, rgba(250, 249, 243, 0) 64%), radial-gradient(54% 52% at 88% 18%, rgba(212, 160, 0, 0.055) 0%, rgba(250, 249, 243, 0) 68%)'
        }}
      />

      {/* Layer 2: Restrained central atmospheric contrast layer behind white-attire photograph */}
      <motion.div
        style={reducedMotion ? undefined : { y: lightY }}
        className="absolute inset-0 flex items-center justify-center"
      >
        {/* Outer slow-drifting warm gold / ivory light cycle (15s imperceptible movement) */}
        <div
          className={`${reducedMotion ? '' : 'bva-hero-light-drift'} absolute top-[47%] left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[440px] sm:w-[620px] sm:h-[520px] lg:w-[760px] lg:h-[600px] rounded-full`}
          style={{
            background:
              'radial-gradient(ellipse at 50% 48%, rgba(226, 206, 146, 0.19) 0%, rgba(212, 160, 0, 0.07) 44%, rgba(250, 249, 243, 0) 74%)'
          }}
        />

        {/* Subtle blue-grey tonal backdrop directly behind the portrait so white shirts read cleanly */}
        <div
          className="absolute top-[51%] left-1/2 -translate-x-1/2 -translate-y-1/2 w-[310px] h-[300px] sm:w-[400px] sm:h-[380px] lg:w-[540px] lg:h-[510px] xl:w-[600px] xl:h-[550px] rounded-full"
          style={{
            background:
              'radial-gradient(ellipse 58% 62% at 50% 50%, rgba(30, 58, 114, 0.125) 0%, rgba(69, 98, 148, 0.075) 36%, rgba(120, 142, 178, 0.03) 62%, rgba(250, 249, 243, 0) 82%)'
          }}
        />
      </motion.div>

      {/* Layer 2b: Crisp warm-ivory readability buffers behind desktop left & right Hero typography zones (zero blur, zero hard edges) */}
      <div
        className="hidden lg:block absolute inset-0"
        style={{
          background:
            'radial-gradient(36% 62% at 14% 48%, rgba(250, 249, 245, 0.86) 0%, rgba(250, 249, 245, 0.52) 58%, rgba(250, 249, 245, 0) 100%), radial-gradient(36% 62% at 86% 48%, rgba(250, 249, 245, 0.88) 0%, rgba(250, 249, 245, 0.56) 58%, rgba(250, 249, 245, 0) 100%)'
        }}
      />

      {/* Layer 3: Fine decorative curved royal-blue regional topographic / coastal contour lines */}
      <motion.div
        style={reducedMotion ? undefined : { y: contourY }}
        className="absolute -inset-x-6 -top-6 -bottom-6 flex items-center justify-center"
      >
        <svg
          viewBox="0 0 1440 680"
          fill="none"
          preserveAspectRatio="xMidYMid slice"
          className="w-full h-full"
        >
          {/* Upper-left sweeping coastal contour */}
          <path
            d="M -60 155 C 145 102, 285 210, 492 178 C 682 148, 845 72, 1085 112 C 1245 138, 1365 108, 1500 72"
            stroke="#073997"
            strokeWidth="1.05"
            strokeOpacity="0.08"
          />
          <path
            d="M -60 210 C 175 162, 335 256, 540 226 C 728 198, 888 128, 1120 162 C 1272 184, 1384 156, 1500 128"
            stroke="#073997"
            strokeWidth="0.9"
            strokeOpacity="0.06"
          />

          {/* Lower gentle regional elevation ribbons */}
          <path
            d="M -60 518 C 190 472, 390 554, 650 518 C 880 486, 1085 436, 1295 476 C 1385 493, 1448 486, 1500 474"
            stroke="#073997"
            strokeWidth="1.05"
            strokeOpacity="0.075"
          />
          <path
            d="M -60 564 C 215 524, 422 596, 682 560 C 908 528, 1110 484, 1320 520 C 1396 534, 1455 528, 1500 518"
            stroke="#073997"
            strokeWidth="0.85"
            strokeOpacity="0.055"
          />

          {/* Subtle golden horizon whisper line behind leadership composition */}
          <path
            d="M -40 370 C 260 338, 490 398, 740 364 C 985 330, 1220 380, 1480 342"
            stroke="#B68B12"
            strokeWidth="0.9"
            strokeOpacity="0.085"
          />
        </svg>
      </motion.div>

      {/* Subtle bottom seam blending cleanly into the ornamental divider without masking 3D glass */}
      <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#FAF9F5]/45 to-transparent" />
    </motion.div>
  );
};
