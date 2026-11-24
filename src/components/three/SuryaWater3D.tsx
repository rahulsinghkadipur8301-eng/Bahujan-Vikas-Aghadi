import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Droplets, MapPin, RotateCcw, ShieldCheck } from 'lucide-react';
import { Lang, t } from '../../data/dossier/types';
import { SURYA_ALLOCATION_DATA } from '../../data/dossier/developmentDossier';

interface SuryaWater3DProps {
  lang: Lang;
}

interface StageSpec {
  id: string;
  stepNo: string;
  label: { mr: string; en: string; hi: string };
  detail: { mr: string; en: string; hi: string };
  metric: string;
  /** Subtle focus marker coordinate (%) on the verified aerial Surya treatment plant photograph */
  pinX: number;
  pinY: number;
}

const STAGES: StageSpec[] = [
  {
    id: 'dam',
    stepNo: '01',
    label: { mr: '१. सूर्य धरण', en: '1. Surya Dam Source', hi: '1. सूर्य बांध स्रोत' },
    detail: {
      mr: 'पालघर जिल्ह्यातील सूर्य प्रकल्प जलस्रोत — एकूण ४०३ MLD प्रादेशिक क्षमता (MMRDA).',
      en: 'Palghar district raw-water intake anchoring MMRDA’s 403 MLD regional bulk scheme.',
      hi: 'पालघर जिले में 403 MLD क्षेत्रीय योजना का मुख्य जल स्रोत।'
    },
    metric: '403 MLD Planned',
    pinX: 78,
    pinY: 22
  },
  {
    id: 'wtp',
    stepNo: '02',
    label: {
      mr: '२. वेती जलशुद्धीकरण केंद्र',
      en: '2. Veti Water Treatment Plant',
      hi: '2. वेती जल शोधन संयंत्र'
    },
    detail: {
      mr: 'मोठ्या प्रमाणावरील जलशुद्धीकरण व दाबयुक्त मुख्य जलवाहिनीद्वारे वहन.',
      en: 'Bulk water treatment clarifiers & filtration basins feeding pressurized transmission mains southward.',
      hi: 'मुख्य पारेषण पाइपलाइन को शुद्ध जल उपलब्ध कराने वाला संयंत्र।'
    },
    metric: 'Bulk Treatment',
    pinX: 64,
    pinY: 56
  },
  {
    id: 'mbr',
    stepNo: '03',
    label: {
      mr: '३. काशिदकोपर MBR',
      en: '3. Kashidkopar Master Reservoir',
      hi: '3. काशिदकोपर मास्टर जलाशय'
    },
    detail: {
      mr: '१५ नोव्हेंबर २०२३ पासून टप्पा १ नियमित पुरवठा — सुमारे १४ लाख नागरिकांना लाभ (MMRDA).',
      en: 'Master Balancing Reservoir delivering 160–170 MLD Phase I supply since 15 Nov 2023 (~14 lakh pop).',
      hi: '15 नवंबर 2023 से चरण 1 की नियमित आपूर्ति (लगभग 14 लाख आबादी)।'
    },
    metric: '160–170 MLD Live',
    pinX: 41,
    pinY: 62
  },
  {
    id: 'allocations',
    stepNo: '04',
    label: {
      mr: '४. त्रिसूत्री पाणी वाटप',
      en: '4. Three-Way Bulk Allocation',
      hi: '4. त्रि-स्तरीय जल आवंटन'
    },
    detail: {
      mr: 'VVCMC: १७० MLD · मीरा-भाईंदर (MBMC): २१८ MLD · ४४ गावे: १५ MLD · टप्पा २ लक्ष्य: डिसेंबर २०२६.',
      en: 'VVCMC: 170 MLD · Mira-Bhayandar (MBMC): 218 MLD · 44 En-Route Villages: 15 MLD · Phase II target: Dec 2026.',
      hi: 'VVCMC: 170 MLD · मीरा-भाईंदर: 218 MLD · 44 गांव: 15 MLD · चरण 2 लक्ष्य: दिसंबर 2026।'
    },
    metric: '170 + 218 + 15 MLD',
    pinX: 42,
    pinY: 42
  }
];

/**
 * Light-Canvas Interactive Aerial Infrastructure Showcase for MMRDA Surya Water System (403 MLD).
 * Replaces the old dark-blue illustrative 3D schematic with the verified aerial water treatment plant landscape
 * paired with interactive 4-stage telemetry & 170 + 218 + 15 = 403 MLD allocation visualization.
 */
export const SuryaWater3D: React.FC<SuryaWater3DProps> = ({ lang }) => {
  const [activeStageId, setActiveStageId] = useState<string>('allocations');
  const activeStage = STAGES.find((s) => s.id === activeStageId) || STAGES[3];

  const vvcmcPct = Math.round(
    (SURYA_ALLOCATION_DATA.vvcmcMld / SURYA_ALLOCATION_DATA.totalMld) * 100
  );
  const mbmcPct = Math.round(
    (SURYA_ALLOCATION_DATA.mbmcMld / SURYA_ALLOCATION_DATA.totalMld) * 100
  );
  const villagesPct = 100 - vvcmcPct - mbmcPct;

  return (
    <div
      data-testid="surya-aerial-showcase"
      className="rounded-3xl border-2 border-[#0A1B42]/16 bg-[#FAF9F5] overflow-hidden shadow-[0_14px_36px_rgba(10,27,66,0.07)]"
    >
      {/* Top Golden-Navy Hairline */}
      <div
        aria-hidden="true"
        className="h-[3px] w-full bg-gradient-to-r from-[#0A1B42] via-[#D4A000] to-[#0A1B42]"
      />

      {/* Light-Canvas Header Bar */}
      <div className="px-4 sm:px-6 py-3.5 bg-white border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-xs font-mono font-bold text-[#0A1B42]">
          <span className="w-7 h-7 rounded-lg bg-[#FFF033] ring-1 ring-[#0A1B42]/25 flex items-center justify-center shrink-0">
            <Droplets className="w-4 h-4 text-[#0A1B42]" />
          </span>
          <span className="tracking-wide">
            {lang === 'mr'
              ? 'MMRDA सूर्य प्रादेशिक पाणीपुरवठा केंद्र — हवाई दृश्य व ४-टप्पा आढावा (४०३ MLD)'
              : lang === 'hi'
              ? 'MMRDA सूर्य क्षेत्रीय जल शोधन संयंत्र — हवाई दृश्य एवं 4-चरण विवरण (403 MLD)'
              : 'MMRDA SURYA REGIONAL WATER TREATMENT FACILITY · AERIAL STAGE VIEW (403 MLD)'}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setActiveStageId('allocations')}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-xl bg-[#FAF9F5] hover:bg-[#FFF033] border border-[#0A1B42]/20 text-[#0A1B42] text-xs font-extrabold cursor-pointer transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{lang === 'mr' ? 'मूळ दृश्य' : 'Reset'}</span>
        </button>
      </div>

      {/* Verified Aerial Water Treatment Plant Landscape with Interactive Stage Hotspots */}
      <div className="relative w-full aspect-[16/9] sm:aspect-[21/10] bg-[#EFECE3] overflow-hidden">
        <img
          src="/images/verified/surya_aerial_treatment_plant.png"
          data-testid="surya-aerial-treatment-image"
          alt={
            lang === 'mr'
              ? 'सूर्य प्रादेशिक पाणीपुरवठा प्रकल्पाचे जलशुद्धीकरण केंद्र — विहंगम हवाई दृश्य'
              : lang === 'hi'
              ? 'सूर्य क्षेत्रीय जल आपूर्ति परियोजना के जल शोधन संयंत्र का हवाई दृश्य'
              : 'Aerial landscape photograph of the Surya Regional Water Treatment Plant clarifiers and filtration complex'
          }
          className="w-full h-full object-cover transition-transform duration-700"
        />

        {/* Subtle light edge scrim at bottom only so floating telemetry badge stays crisp */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/55 via-black/15 to-transparent"
        />

        {/* Interactive Stage Pin Markers Positioned Over Aerial Facility */}
        {STAGES.map((stage) => {
          const isActive = stage.id === activeStage.id;
          return (
            <button
              key={stage.id}
              type="button"
              onClick={() => setActiveStageId(stage.id)}
              style={{ left: `${stage.pinX}%`, top: `${stage.pinY}%` }}
              aria-label={t(stage.label, lang)}
              className={`absolute -translate-x-1/2 -translate-y-1/2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono font-black transition-all cursor-pointer shadow-md ${
                isActive
                  ? 'bg-[#FFF033] text-[#0A1B42] ring-2 ring-[#0A1B42] scale-110 z-20'
                  : 'bg-white/92 text-[#0A1B42] hover:bg-[#FFF033] ring-1 ring-[#0A1B42]/40 z-10'
              }`}
            >
              <MapPin className="w-3 h-3 shrink-0" />
              <span>{stage.stepNo}</span>
            </button>
          );
        })}

        {/* Floating Active Metric Pill at Bottom-Left */}
        <div className="absolute bottom-3 left-3 sm:bottom-4 sm:left-4 z-20 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-white/95 backdrop-blur-sm border border-[#0A1B42]/20 shadow-sm">
          <ShieldCheck className="w-4 h-4 text-[#073997] shrink-0" />
          <span className="text-xs font-extrabold text-[#0A1B42] font-marathi">
            {t(activeStage.label, lang)} ·{' '}
            <span className="font-mono text-[#073997]">{activeStage.metric}</span>
          </span>
        </div>
      </div>

      {/* Interactive 4-Stage Selector + 170 + 218 + 15 = 403 MLD Breakdown (ZERO Blue Background!) */}
      <div className="p-4 sm:p-6 bg-white border-t border-[#E2E8F0] space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {STAGES.map((stage) => {
            const isSelected = stage.id === activeStage.id;
            return (
              <button
                key={stage.id}
                type="button"
                onClick={() => setActiveStageId(stage.id)}
                className={`px-3.5 py-2.5 min-h-[44px] rounded-xl text-left transition-all cursor-pointer border ${
                  isSelected
                    ? 'bg-[#FFF033] text-[#0A1B42] border-[#0A1B42] shadow-xs'
                    : 'bg-[#FAF9F5] text-[#0A1B42] border-[#E2E8F0] hover:border-[#0A1B42]/45'
                }`}
              >
                <p className="text-[10px] font-mono font-bold text-[#073997]">{stage.metric}</p>
                <p className="text-xs font-extrabold font-marathi leading-snug mt-0.5">
                  {t(stage.label, lang)}
                </p>
              </button>
            );
          })}
        </div>

        {/* Active Stage Summary & Allocation Formula */}
        <div className="rounded-2xl bg-[#FAF9F5] border border-[#E2E8F0] p-4 sm:p-5 space-y-3.5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2">
            <p className="text-xs sm:text-sm text-[#1E293B] leading-relaxed">
              <strong className="text-[#0A1B42] font-mono mr-1.5">{activeStage.metric}:</strong>
              {t(activeStage.detail, lang)}
            </p>
            <span className="inline-flex items-center px-3 py-1 rounded-lg bg-white border border-[#0A1B42]/20 text-xs font-mono font-black text-[#0A1B42] shrink-0 tabular-nums">
              {SURYA_ALLOCATION_DATA.vvcmcMld} + {SURYA_ALLOCATION_DATA.mbmcMld} +{' '}
              {SURYA_ALLOCATION_DATA.enRouteVillagesMld} = {SURYA_ALLOCATION_DATA.totalMld} MLD
            </span>
          </div>

          {/* Animated 3-Way Bulk Allocation Bar */}
          <div className="w-full h-3 rounded-full bg-[#E2E8F0] overflow-hidden flex p-0.5 gap-0.5">
            <motion.div
              initial={{ width: 0 }}
              whileInView={{ width: `${vvcmcPct}%` }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.75 }}
              className="h-full rounded-l-full bg-[#0A1B42]"
              title={`VVCMC: ${SURYA_ALLOCATION_DATA.vvcmcMld} MLD`}
            />
            <motion.div
              initial={{ width: 0 }}
              whileInView={{ width: `${mbmcPct}%` }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.75, delay: 0.1 }}
              className="h-full bg-[#073997]"
              title={`MBMC: ${SURYA_ALLOCATION_DATA.mbmcMld} MLD`}
            />
            <motion.div
              initial={{ width: 0 }}
              whileInView={{ width: `${villagesPct}%` }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.75, delay: 0.2 }}
              className="h-full rounded-r-full bg-[#D4A000]"
              title={`44 En-Route Villages: ${SURYA_ALLOCATION_DATA.enRouteVillagesMld} MLD`}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 text-[11px] font-semibold text-[#475569]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#0A1B42]" />
              VVCMC: {SURYA_ALLOCATION_DATA.vvcmcMld} MLD ({vvcmcPct}%)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#073997]" />
              Mira-Bhayandar (MBMC): {SURYA_ALLOCATION_DATA.mbmcMld} MLD ({mbmcPct}%)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#D4A000]" />
              44 En-Route Villages: {SURYA_ALLOCATION_DATA.enRouteVillagesMld} MLD ({villagesPct}%)
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
