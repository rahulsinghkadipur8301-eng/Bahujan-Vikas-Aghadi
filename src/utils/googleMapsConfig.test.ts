import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_GOOGLE_MAPS_MAP_ID,
  GOOGLE_MAPS_ATTRIBUTION_ID,
  classifyGoogleMapsConsoleError,
  hasSessionMapConfigFailed,
  markSessionMapConfigFailed,
  resetSessionMapConfigFailed,
  resolveGoogleMapsMapId,
  shouldActivateEmbedFallback,
  shouldRenderAdvancedMarkers
} from './googleMapsConfig';

describe('googleMapsConfig', () => {
  it('resolves valid Cloud Map IDs and falls back to DEMO_MAP_ID when empty or placeholder', () => {
    assert.equal(resolveGoogleMapsMapId(undefined), DEFAULT_GOOGLE_MAPS_MAP_ID);
    assert.equal(resolveGoogleMapsMapId(''), DEFAULT_GOOGLE_MAPS_MAP_ID);
    assert.equal(resolveGoogleMapsMapId('   '), DEFAULT_GOOGLE_MAPS_MAP_ID);
    assert.equal(resolveGoogleMapsMapId('YOUR_MAP_ID'), DEFAULT_GOOGLE_MAPS_MAP_ID);
    assert.equal(resolveGoogleMapsMapId('null'), DEFAULT_GOOGLE_MAPS_MAP_ID);
    assert.equal(resolveGoogleMapsMapId('bad map id'), DEFAULT_GOOGLE_MAPS_MAP_ID);
    assert.equal(resolveGoogleMapsMapId('  a1b2c3d4e5f67890  '), 'a1b2c3d4e5f67890');
    assert.equal(GOOGLE_MAPS_ATTRIBUTION_ID, 'gmp_mcp_codeassist_v1_aistudio');
  });

  it('classifies Google Maps console errors accurately', () => {
    assert.equal(
      classifyGoogleMapsConsoleError(
        'Google Maps JavaScript API: Unable to fetch configuration for mapId DEMO_MAP_ID'
      ),
      'map_config'
    );
    assert.equal(
      classifyGoogleMapsConsoleError(
        'The map is initialized without a valid Map ID, which will prevent use of Advanced Markers.'
      ),
      'map_config'
    );
    assert.equal(
      classifyGoogleMapsConsoleError('Google Maps JavaScript API error: OverQuotaMapError'),
      'quota'
    );
    assert.equal(
      classifyGoogleMapsConsoleError('Google Maps JavaScript API error: RefererNotAllowedMapError'),
      'auth'
    );
    assert.equal(
      classifyGoogleMapsConsoleError('Google Maps JavaScript API error: BillingNotEnabledMapError'),
      'auth'
    );
    assert.equal(classifyGoogleMapsConsoleError('Unrelated console message'), null);
  });

  it('only permits AdvancedMarker rendering when map is ready, capable, and healthy', () => {
    assert.equal(
      shouldRenderAdvancedMarkers({
        isMapReady: false,
        isAdvancedMarkersAvailable: false,
        hasConfigFailure: false
      }),
      false
    );
    assert.equal(
      shouldRenderAdvancedMarkers({
        isMapReady: true,
        isAdvancedMarkersAvailable: false,
        hasConfigFailure: false
      }),
      false
    );
    assert.equal(
      shouldRenderAdvancedMarkers({
        isMapReady: true,
        isAdvancedMarkersAvailable: true,
        hasConfigFailure: true
      }),
      false
    );
    assert.equal(
      shouldRenderAdvancedMarkers({
        isMapReady: true,
        isAdvancedMarkersAvailable: true,
        hasConfigFailure: false
      }),
      true
    );
  });

  it('activates embed fallback on missing key, API failure, or map config failure', () => {
    assert.equal(
      shouldActivateEmbedFallback({ apiKey: '', loadingStatus: 'LOADED', hasConfigFailure: false }),
      true
    );
    assert.equal(
      shouldActivateEmbedFallback({
        apiKey: 'AIzaTestKey',
        loadingStatus: 'FAILED',
        hasConfigFailure: false
      }),
      true
    );
    assert.equal(
      shouldActivateEmbedFallback({
        apiKey: 'AIzaTestKey',
        loadingStatus: 'AUTH_FAILURE',
        hasConfigFailure: false
      }),
      true
    );
    assert.equal(
      shouldActivateEmbedFallback({
        apiKey: 'AIzaTestKey',
        loadingStatus: 'LOADED',
        hasConfigFailure: true
      }),
      true
    );
    assert.equal(
      shouldActivateEmbedFallback({
        apiKey: 'AIzaTestKey',
        loadingStatus: 'LOADED',
        hasConfigFailure: false
      }),
      false
    );
  });

  it('tracks and resets session map config failure state', () => {
    resetSessionMapConfigFailed();
    assert.equal(hasSessionMapConfigFailed(), false);
    markSessionMapConfigFailed();
    assert.equal(hasSessionMapConfigFailed(), true);
    resetSessionMapConfigFailed();
    assert.equal(hasSessionMapConfigFailed(), false);
  });
});
