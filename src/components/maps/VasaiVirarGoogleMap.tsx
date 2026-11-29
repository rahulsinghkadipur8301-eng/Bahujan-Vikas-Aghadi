import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useMap
} from '@vis.gl/react-google-maps';
import { ExternalLink, Layers, Map as MapIcon, MapPin, Mountain, RotateCcw } from 'lucide-react';
import { Lang } from '../../data/dossier/types';
import { GoogleMapsEmbedFallback } from './GoogleMapsEmbedFallback';
import { GoogleMapsCapabilityObserver } from './GoogleMapsCapabilityObserver';
import {
  GOOGLE_MAPS_ATTRIBUTION_ID,
  hasSessionMapConfigFailed,
  resolveGoogleMapsMapId,
  shouldActivateEmbedFallback,
  shouldRenderAdvancedMarkers
} from '../../utils/googleMapsConfig';

export interface GoogleMapSpot {
  id: string;
  title: string;
  subtitle?: string;
  description?: string;
  badge?: string;
  lat: number;
  lng: number;
  mapsUrl: string;
  pinVariant?: 'primary' | 'head-office' | 'secondary' | 'warning';
}

interface VasaiVirarGoogleMapProps {
  lang: Lang;
  spots: GoogleMapSpot[];
  selectedId: string | null;
  onSelectSpot: (id: string) => void;
  heightClass?: string;
  defaultCenter?: { lat: number; lng: number };
  defaultZoom?: number;
  showQuickBar?: boolean;
}

const DEFAULT_CENTER = { lat: 19.412, lng: 72.815 };

type AdvancedMarkerNode = ReturnType<typeof useAdvancedMarkerRef>[1];

interface SpotMarkerProps {
  spot: GoogleMapSpot;
  isSelected: boolean;
  zIndex: number;
  onSelect: (id: string, marker: AdvancedMarkerNode) => void;
}

const SpotAdvancedMarker: React.FC<SpotMarkerProps> = ({
  spot,
  isSelected,
  zIndex,
  onSelect
}) => {
  const [markerRef, marker] = useAdvancedMarkerRef();

  const colors = useMemo(() => {
    if (isSelected) {
      return {
        background: '#FFEB00',
        borderColor: '#10285D',
        glyphColor: '#10285D',
        scale: 1.28
      };
    }
    if (spot.pinVariant === 'head-office') {
      return {
        background: '#D7B45B',
        borderColor: '#10285D',
        glyphColor: '#10285D',
        scale: 1.22
      };
    }
    if (spot.pinVariant === 'warning') {
      return {
        background: '#D97706',
        borderColor: '#FFFFFF',
        glyphColor: '#FFFFFF',
        scale: 1.0
      };
    }
    if (spot.pinVariant === 'secondary') {
      return {
        background: '#1E64D8',
        borderColor: '#FFFFFF',
        glyphColor: '#FFEB00',
        scale: 1.0
      };
    }
    return {
      background: '#073997',
      borderColor: '#FFFFFF',
      glyphColor: '#FFEB00',
      scale: 1.05
    };
  }, [isSelected, spot.pinVariant]);

  useEffect(() => {
    if (isSelected && marker) {
      onSelect(spot.id, marker);
    }
  }, [isSelected, marker, spot.id, onSelect]);

  return (
    <AdvancedMarker
      ref={markerRef}
      position={{ lat: spot.lat, lng: spot.lng }}
      title={spot.title}
      zIndex={zIndex}
      onClick={() => onSelect(spot.id, marker)}
    >
      <Pin
        background={colors.background}
        borderColor={colors.borderColor}
        glyphColor={colors.glyphColor}
        scale={colors.scale}
      />
    </AdvancedMarker>
  );
};

const CameraController: React.FC<{
  selectedSpot: GoogleMapSpot | undefined;
  defaultCenter: { lat: number; lng: number };
  defaultZoom: number;
  resetCounter: number;
}> = ({ selectedSpot, defaultCenter, defaultZoom, resetCounter }) => {
  const map = useMap();

  useEffect(() => {
    if (!map || !selectedSpot) return;
    map.panTo({ lat: selectedSpot.lat, lng: selectedSpot.lng });
    const currentZoom = map.getZoom() ?? defaultZoom;
    if (currentZoom < 13) {
      map.setZoom(13);
    }
  }, [map, selectedSpot, defaultZoom]);

  useEffect(() => {
    if (!map || resetCounter === 0) return;
    map.panTo(defaultCenter);
    map.setZoom(defaultZoom);
  }, [map, defaultCenter, defaultZoom, resetCounter]);

  return null;
};

export const VasaiVirarGoogleMap: React.FC<VasaiVirarGoogleMapProps> = ({
  lang,
  spots,
  selectedId,
  onSelectSpot,
  heightClass = 'h-[440px] sm:h-[520px]',
  defaultCenter = DEFAULT_CENTER,
  defaultZoom = 11,
  showQuickBar = true
}) => {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';
  const mapId = resolveGoogleMapsMapId(import.meta.env.VITE_GOOGLE_MAPS_MAP_ID);
  const [mapTypeId, setMapTypeId] = useState<'roadmap' | 'hybrid' | 'terrain'>('roadmap');
  const [activeMarker, setActiveMarker] = useState<AdvancedMarkerNode>(null);
  const [infoOpen, setInfoOpen] = useState<boolean>(true);
  const [resetCounter, setResetCounter] = useState(0);
  const [isMapReady, setIsMapReady] = useState(false);
  const [advancedMarkersAvailable, setAdvancedMarkersAvailable] = useState(false);
  const [mapConfigFailed, setMapConfigFailed] = useState<boolean>(() =>
    hasSessionMapConfigFailed()
  );

  const useEmbedFallback = shouldActivateEmbedFallback({
    apiKey,
    hasConfigFailure: mapConfigFailed
  });
  const canRenderAdvancedMarkers = shouldRenderAdvancedMarkers({
    isMapReady,
    isAdvancedMarkersAvailable: advancedMarkersAvailable,
    hasConfigFailure: mapConfigFailed
  });

  const handleMapConfigFailure = useCallback(() => {
    setMapConfigFailed(true);
    setActiveMarker(null);
  }, []);

  const sortedSpots = useMemo(
    () => [...spots].sort((a, b) => b.lat - a.lat),
    [spots]
  );

  const selectedSpot = useMemo(
    () => spots.find((s) => s.id === selectedId) || spots[0],
    [spots, selectedId]
  );

  const handleMarkerSelect = useCallback(
    (id: string, marker: AdvancedMarkerNode) => {
      if (id !== selectedId) {
        onSelectSpot(id);
      }
      setActiveMarker(marker);
      setInfoOpen(true);
    },
    [onSelectSpot, selectedId]
  );

  const handleResetView = () => {
    setResetCounter((c) => c + 1);
    setInfoOpen(false);
  };

  return (
    <div className="w-full rounded-2xl overflow-hidden border border-slate-200 bg-white shadow-lg">
      {/* Top Toolbar: Map Type & Reset */}
      <div className="px-4 py-3 bg-[#10285D] text-white flex flex-wrap items-center justify-between gap-3 border-b border-white/10">
        <div className="flex items-center gap-2 text-xs font-bold">
          <MapPin className="w-4 h-4 text-[#FFEB00] shrink-0" />
          <span className="font-marathi">
            {lang === 'mr'
              ? 'अस्सल Google Maps — वसई · विरार · नालासोपारा · पालघर'
              : lang === 'hi'
              ? 'वास्तविक Google Maps — वसई · विरार · नालासोपारा · पालघर'
              : 'Live Google Maps — Vasai · Virar · Nalasopara · Palghar'}
          </span>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <div className="inline-flex items-center rounded-lg bg-white/10 p-0.5 text-[11px] font-bold">
            {(
              [
                {
                  id: 'roadmap',
                  label: lang === 'mr' ? 'नकाशा' : lang === 'hi' ? 'मानचित्र' : 'Map',
                  Icon: MapIcon
                },
                {
                  id: 'hybrid',
                  label: lang === 'mr' ? 'उपग्रह' : lang === 'hi' ? 'उपग्रह' : 'Satellite',
                  Icon: Layers
                },
                {
                  id: 'terrain',
                  label: lang === 'mr' ? 'भूप्रदेश' : lang === 'hi' ? 'भूभाग' : 'Terrain',
                  Icon: Mountain
                }
              ] as const
            ).map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setMapTypeId(id)}
                aria-pressed={mapTypeId === id}
                className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors inline-flex items-center gap-1 whitespace-nowrap ${
                  mapTypeId === id
                    ? 'bg-[#FFEB00] text-[#10285D]'
                    : 'text-blue-100 hover:text-white'
                }`}
              >
                <Icon className="w-3 h-3 shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleResetView}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-bold cursor-pointer transition-colors"
            aria-label="Reset map view"
          >
            <RotateCcw className="w-3 h-3" />
            <span>{lang === 'mr' ? 'मूळ दृश्य' : lang === 'hi' ? 'रीसेट' : 'Reset'}</span>
          </button>
        </div>
      </div>

      {/* Live Google Map Canvas (Explicit CSS Height — CF2) */}
      <div className={`relative w-full ${heightClass}`}>
        {!useEmbedFallback ? (
          <APIProvider
            apiKey={apiKey}
            libraries={['marker']}
            language="en"
            region="IN"
          >
            <GoogleMap
              mapId={mapId}
              defaultCenter={defaultCenter}
              defaultZoom={defaultZoom}
              mapTypeId={mapTypeId}
              gestureHandling="cooperative"
              streetViewControl={false}
              fullscreenControl={true}
              mapTypeControl={false}
              cameraControl={false}
              rotateControl={false}
              zoomControl={true}
              internalUsageAttributionIds={[GOOGLE_MAPS_ATTRIBUTION_ID]}
              style={{ width: '100%', height: '100%' }}
            >
              <GoogleMapsCapabilityObserver
                onMapReadyChange={setIsMapReady}
                onAdvancedMarkersChange={setAdvancedMarkersAvailable}
                onConfigFailure={handleMapConfigFailure}
              />

              <CameraController
                selectedSpot={selectedSpot}
                defaultCenter={defaultCenter}
                defaultZoom={defaultZoom}
                resetCounter={resetCounter}
              />

              {canRenderAdvancedMarkers &&
                sortedSpots.map((spot, idx) => (
                  <SpotAdvancedMarker
                    key={spot.id}
                    spot={spot}
                    isSelected={selectedSpot?.id === spot.id}
                    zIndex={selectedSpot?.id === spot.id ? 1000 : idx + 1}
                    onSelect={handleMarkerSelect}
                  />
                ))}

              {canRenderAdvancedMarkers && infoOpen && selectedSpot && activeMarker && (
                <InfoWindow
                  anchor={activeMarker}
                  onCloseClick={() => setInfoOpen(false)}
                  maxWidth={290}
                >
                  <div className="p-1 space-y-1.5 text-[#17243D] font-sans">
                    {selectedSpot.badge && (
                      <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#073997]">
                        {selectedSpot.badge}
                      </p>
                    )}
                    <h4 className="text-sm font-black text-[#10285D] font-marathi leading-snug">
                      {selectedSpot.title}
                    </h4>
                    {selectedSpot.subtitle && (
                      <p className="text-[11px] font-semibold text-slate-600">
                        {selectedSpot.subtitle}
                      </p>
                    )}
                    {selectedSpot.description && (
                      <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">
                        {selectedSpot.description}
                      </p>
                    )}
                    <div className="pt-1.5 flex items-center justify-between gap-2 border-t border-slate-100">
                      <span className="text-[10px] font-mono text-slate-500 tabular-nums">
                        {selectedSpot.lat.toFixed(4)}°N, {selectedSpot.lng.toFixed(4)}°E
                      </span>
                      <a
                        href={selectedSpot.mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#073997] hover:underline"
                      >
                        <span>{lang === 'mr' ? 'दिशानिर्देश' : 'Directions'}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                </InfoWindow>
              )}
            </GoogleMap>
          </APIProvider>
        ) : (
          <GoogleMapsEmbedFallback
            lat={resetCounter > 0 && !infoOpen ? defaultCenter.lat : selectedSpot?.lat ?? defaultCenter.lat}
            lng={resetCounter > 0 && !infoOpen ? defaultCenter.lng : selectedSpot?.lng ?? defaultCenter.lng}
            zoom={resetCounter > 0 && !infoOpen ? defaultZoom : selectedSpot ? 14 : defaultZoom}
            mapMode={mapTypeId}
            lang={lang}
            title={selectedSpot?.title || 'Vasai–Virar, Maharashtra'}
            directionsUrl={selectedSpot?.mapsUrl}
          />
        )}
      </div>

      {/* Quick Pin Selector Strip */}
      {showQuickBar && spots.length > 0 && (
        <div className="px-4 py-3 bg-[#F5F7FC] border-t border-slate-200 flex items-center gap-2 overflow-x-auto no-scrollbar">
          <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 shrink-0 mr-1">
            {lang === 'mr' ? 'पिन निवडा:' : 'Pinpoint:'}
          </span>
          {spots.map((spot) => {
            const active = selectedSpot?.id === spot.id;
            return (
              <button
                key={spot.id}
                type="button"
                onClick={() => {
                  onSelectSpot(spot.id);
                  setInfoOpen(true);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer transition-colors shrink-0 ${
                  active
                    ? 'bg-[#073997] text-[#FFEB00]'
                    : 'bg-white border border-slate-200 text-[#10285D] hover:border-[#073997]'
                }`}
              >
                {spot.title}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
