import React, { useEffect, useRef } from 'react';
import { APILoadingStatus, useApiLoadingStatus, useMap } from '@vis.gl/react-google-maps';
import {
  GOOGLE_MAPS_CONFIG_FAILED_EVENT,
  GOOGLE_MAPS_QUOTA_EXCEEDED_EVENT,
  markSessionMapConfigFailed
} from '../../utils/googleMapsConfig';

export interface GoogleMapsCapabilityObserverProps {
  onMapReadyChange: (ready: boolean) => void;
  onAdvancedMarkersChange: (available: boolean) => void;
  onConfigFailure: () => void;
  readinessTimeoutMs?: number;
}

/**
 * Observes google.maps.Map lifecycle (`tilesloaded`, `idle`, `mapcapabilities_changed`)
 * and Maps JS API loading/config failure events so AdvancedMarkers only mount AFTER
 * the map's Map ID configuration has actually resolved with `isAdvancedMarkersAvailable === true`.
 *
 * Note: Google Maps JS API optimistically reports `isAdvancedMarkersAvailable === true`
 * synchronously right after `new google.maps.Map()` BEFORE `mapConfigs:batchGet` completes.
 * Waiting for `tilesloaded`/`idle` ensures zero `<AdvancedMarker>` instances mount when
 * `mapConfigs:batchGet` fails, eliminating "without a valid Map ID" errors completely.
 */
export const GoogleMapsCapabilityObserver: React.FC<GoogleMapsCapabilityObserverProps> = ({
  onMapReadyChange,
  onAdvancedMarkersChange,
  onConfigFailure,
  readinessTimeoutMs = 4500
}) => {
  const map = useMap();
  const status = useApiLoadingStatus();
  const resolvedAvailableRef = useRef(false);
  const settledRef = useRef(false);
  const failedRef = useRef(false);

  const triggerFailure = () => {
    if (failedRef.current) return;
    failedRef.current = true;
    markSessionMapConfigFailed();
    onAdvancedMarkersChange(false);
    onConfigFailure();
  };

  useEffect(() => {
    if (status === APILoadingStatus.FAILED || status === APILoadingStatus.AUTH_FAILURE) {
      triggerFailure();
    }
  }, [status]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleFailureEvent = () => {
      triggerFailure();
    };
    window.addEventListener(GOOGLE_MAPS_CONFIG_FAILED_EVENT, handleFailureEvent);
    window.addEventListener(GOOGLE_MAPS_QUOTA_EXCEEDED_EVENT, handleFailureEvent);
    return () => {
      window.removeEventListener(GOOGLE_MAPS_CONFIG_FAILED_EVENT, handleFailureEvent);
      window.removeEventListener(GOOGLE_MAPS_QUOTA_EXCEEDED_EVENT, handleFailureEvent);
    };
  }, []);

  useEffect(() => {
    if (!map) {
      onMapReadyChange(false);
      onAdvancedMarkersChange(false);
      resolvedAvailableRef.current = false;
      settledRef.current = false;
      return;
    }

    onMapReadyChange(true);
    // Keep AdvancedMarkers deferred until map config settles (avoid optimistic pre-fetch mount)
    onAdvancedMarkersChange(false);
    resolvedAvailableRef.current = false;
    settledRef.current = false;

    const readAvailable = (): boolean => {
      const caps = typeof map.getMapCapabilities === 'function' ? map.getMapCapabilities() : null;
      return Boolean(caps?.isAdvancedMarkersAvailable);
    };

    const settleIfReady = () => {
      if (failedRef.current) return;
      settledRef.current = true;
      const available = readAvailable();
      if (available) {
        resolvedAvailableRef.current = true;
        onAdvancedMarkersChange(true);
      } else {
        triggerFailure();
      }
    };

    const capabilitiesListener = map.addListener('mapcapabilities_changed', () => {
      if (failedRef.current) return;
      const available = readAvailable();
      if (!available) {
        triggerFailure();
        return;
      }
      if (settledRef.current) {
        resolvedAvailableRef.current = true;
        onAdvancedMarkersChange(true);
      }
    });

    const tilesLoadedListener = map.addListener('tilesloaded', settleIfReady);
    const idleListener = map.addListener('idle', settleIfReady);

    const timer =
      readinessTimeoutMs > 0
        ? window.setTimeout(() => {
            if (failedRef.current) return;
            if (!settledRef.current || !resolvedAvailableRef.current) {
              if (readAvailable() && !failedRef.current) {
                settledRef.current = true;
                resolvedAvailableRef.current = true;
                onAdvancedMarkersChange(true);
              } else {
                triggerFailure();
              }
            }
          }, readinessTimeoutMs)
        : null;

    return () => {
      capabilitiesListener.remove();
      tilesLoadedListener.remove();
      idleListener.remove();
      if (timer !== null) {
        window.clearTimeout(timer);
      }
    };
  }, [map, readinessTimeoutMs]);

  return null;
};
