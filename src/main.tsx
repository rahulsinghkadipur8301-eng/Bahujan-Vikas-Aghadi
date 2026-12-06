import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';
import {
  GOOGLE_MAPS_CONFIG_FAILED_EVENT,
  GOOGLE_MAPS_QUOTA_EXCEEDED_EVENT,
  classifyGoogleMapsConsoleError,
  markSessionMapConfigFailed
} from './utils/googleMapsConfig';

// Register PWA service worker for installability and offline asset caching
if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  registerSW({
    immediate: true,
    onRegisterError() {
      // Non-fatal in restricted iframe/sandbox contexts; app continues normally
    }
  });
}

// Google Maps Platform runtime error & quota listener (Maps JS API auth, mapId config, and tile quota)
if (typeof window !== 'undefined') {
  const handleGoogleMapsLog = (args: unknown[]) => {
    const msg = args.map((a) => String(a)).join(' ');
    const category = classifyGoogleMapsConsoleError(msg);
    if (category === 'quota') {
      markSessionMapConfigFailed();
      window.dispatchEvent(new CustomEvent(GOOGLE_MAPS_QUOTA_EXCEEDED_EVENT));
    } else if (category === 'map_config' || category === 'auth') {
      markSessionMapConfigFailed();
      window.dispatchEvent(
        new CustomEvent(GOOGLE_MAPS_CONFIG_FAILED_EVENT, { detail: { category } })
      );
    }
  };

  (window as unknown as { gm_authFailure?: () => void }).gm_authFailure = () => {
    markSessionMapConfigFailed();
    window.dispatchEvent(new CustomEvent(GOOGLE_MAPS_QUOTA_EXCEEDED_EVENT));
    window.dispatchEvent(
      new CustomEvent(GOOGLE_MAPS_CONFIG_FAILED_EVENT, { detail: { category: 'auth' } })
    );
  };

  const origError = console.error;
  console.error = (...args: unknown[]) => {
    origError.apply(console, args);
    handleGoogleMapsLog(args);
  };

  const origWarn = console.warn;
  console.warn = (...args: unknown[]) => {
    const first = typeof args[0] === 'string' ? args[0] : '';
    if (first.includes('THREE.Clock: This module has been deprecated')) {
      return;
    }
    origWarn.apply(console, args);
    handleGoogleMapsLog(args);
  };
}

createRoot(document.getElementById('root')!).render(<App />);
