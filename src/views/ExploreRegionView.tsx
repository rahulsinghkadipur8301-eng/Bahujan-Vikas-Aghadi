import React from 'react';
import { DiscoverVasaiVirarExplorer } from '../components/explore/DiscoverVasaiVirarExplorer';
import { SectionHeader } from '../components/common/SectionHeader';
import { AmbientMotionBackdrop } from '../components/AmbientMotionBackdrop';
import { Lang } from '../data/dossier/types';
import { VASAI_VIRAR_DESTINATIONS } from '../data/destinations';

interface ExploreRegionViewProps {
  currentLang: Lang;
}

export const ExploreRegionView: React.FC<ExploreRegionViewProps> = ({ currentLang }) => {
  const verifiedPinCount = VASAI_VIRAR_DESTINATIONS.filter(
    (d) => d.coordinateStatus === 'verified'
  ).length;
  const nearbyCount = VASAI_VIRAR_DESTINATIONS.filter((d) => d.outsideMunicipalLimits).length;

  return (
    <div className="w-full bg-[#FAF9F5]/55">
      {/* Editorial Top Strip (Zero Blue Background — Light Canvas + Centered Animated Title) */}
      <section className="relative overflow-hidden w-full bg-[#FAF9F5] text-[#0A1B42] border-b border-slate-200/80 bva-section">
        <AmbientMotionBackdrop variant="warm" />
        <div className="bva-container relative z-10">
          <SectionHeader
            as="h1"
            eyebrow={
              currentLang === 'mr'
                ? `वसई–विरार पर्यटन व वारसा शोधक · ${VASAI_VIRAR_DESTINATIONS.length} स्थळे · थेट GOOGLE MAPS`
                : currentLang === 'hi'
                ? `वसई–विरार पर्यटन एवं विरासत एक्सप्लोरर · ${VASAI_VIRAR_DESTINATIONS.length} स्थल`
                : `DISCOVER VASAI–VIRAR · ${VASAI_VIRAR_DESTINATIONS.length} DESTINATIONS · GOOGLE MAPS`
            }
            title={
              currentLang === 'mr'
                ? 'मंदिरे, समुद्रकिनारे, ऐतिहासिक किल्ले, निसर्ग व धबधबे'
                : currentLang === 'hi'
                ? 'मंदिर, समुद्र तट, ऐतिहासिक किले, प्रकृति और झरने'
                : 'Temples, Beaches, Coastal Forts, Wildlife & Waterfalls'
            }
            summary={`${verifiedPinCount} ${
              currentLang === 'mr' ? 'प्रमाणित पिन' : 'Verified Map Pins'
            } · ${nearbyCount} ${
              currentLang === 'mr' ? 'नजीकची स्थळे (VVCMC बाहेर)' : 'Nearby (Outside VVCMC)'
            }`}
            className="!pb-0"
          />
        </div>
      </section>

      {/* Flagship Scroll-Synchronized Google Maps Explorer */}
      <section className="py-8 lg:py-10">
        <div className="bva-container">
          <DiscoverVasaiVirarExplorer currentLang={currentLang} mode="fullpage" />
        </div>
      </section>
    </div>
  );
};
