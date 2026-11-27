import React from 'react';
import { ExternalLink, Navigation } from 'lucide-react';
import { Lang } from '../../data/dossier/types';

export interface GoogleMapsEmbedFallbackProps {
  lat: number;
  lng: number;
  zoom?: number;
  mapMode?: 'roadmap' | 'hybrid' | 'terrain';
  lang: Lang;
  title: string;
  directionsUrl?: string;
}

/**
 * Builds an interactive Google Maps embed URL that renders a live pan/zoom Google Map
 * whenever VITE_GOOGLE_MAPS_API_KEY is not configured or fails on external deployments (e.g. Vercel).
 */
export function buildGoogleMapsEmbedUrl(params: {
  lat: number;
  lng: number;
  zoom: number;
  mapMode: 'roadmap' | 'hybrid' | 'terrain';
  lang: Lang;
}): string {
  const tParam =
    params.mapMode === 'hybrid' ? 'k' : params.mapMode === 'terrain' ? 'p' : 'm';
  const hl = params.lang === 'mr' ? 'mr' : params.lang === 'hi' ? 'hi' : 'en';
  const q = `${params.lat.toFixed(6)},${params.lng.toFixed(6)}`;
  return `https://maps.google.com/maps?q=${encodeURIComponent(q)}&ll=${encodeURIComponent(
    q
  )}&z=${params.zoom}&t=${tParam}&hl=${hl}&output=embed`;
}

export const GoogleMapsEmbedFallback: React.FC<GoogleMapsEmbedFallbackProps> = ({
  lat,
  lng,
  zoom = 14,
  mapMode = 'roadmap',
  lang,
  title,
  directionsUrl
}) => {
  const src = buildGoogleMapsEmbedUrl({ lat, lng, zoom, mapMode, lang });

  return (
    <div
      data-testid="live-google-map-embed"
      className="relative w-full h-full bg-[#FAF9F5]"
    >
      <iframe
        key={`${lat.toFixed(5)}-${lng.toFixed(5)}-${zoom}-${mapMode}-${lang}`}
        title={title}
        src={src}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        allowFullScreen
        className="w-full h-full border-0 block"
      />

      {directionsUrl && (
        <div className="pointer-events-none absolute bottom-3 left-3 right-14 z-10 flex items-center justify-between gap-2">
          <a
            href={directionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="pointer-events-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/95 hover:bg-[#FFF033] text-[#0A1B42] border border-[#0A1B42]/20 shadow-md text-[11px] font-extrabold transition-colors max-w-full"
          >
            <Navigation className="w-3.5 h-3.5 text-[#073997] shrink-0" />
            <span className="truncate font-marathi">{title}</span>
            <ExternalLink className="w-3 h-3 shrink-0 opacity-70" />
          </a>
        </div>
      )}
    </div>
  );
};
