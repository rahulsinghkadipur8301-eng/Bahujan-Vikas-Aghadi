import { useCallback, useEffect, useState } from 'react';
import {
  detectPwaPlatform,
  resolveInstallMode,
  type PwaInstallMode,
  type PwaPlatform
} from '../utils/pwaRules';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export interface UsePWAInstallResult {
  isInstallable: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  isAndroid: boolean;
  platform: PwaPlatform;
  installMode: PwaInstallMode;
  install: () => Promise<boolean>;
}

// Preserve event across component mounts/remounts in case beforeinstallprompt fires early
let cachedDeferredPrompt: BeforeInstallPromptEvent | null = null;

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    cachedDeferredPrompt = event as BeforeInstallPromptEvent;
  });
}

export function usePWAInstall(): UsePWAInstallResult {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(
    cachedDeferredPrompt
  );
  const [platformInfo, setPlatformInfo] = useState(() => {
    if (typeof window === 'undefined') {
      return {
        isInstalled: false,
        isIOS: false,
        isAndroid: false,
        platform: 'desktop' as PwaPlatform
      };
    }
    return detectPwaPlatform({
      userAgent: window.navigator.userAgent,
      isStandaloneMatch: window.matchMedia('(display-mode: standalone)').matches,
      navigatorStandalone: (window.navigator as unknown as { standalone?: boolean }).standalone,
      maxTouchPoints: window.navigator.maxTouchPoints
    });
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const standaloneQuery = window.matchMedia('(display-mode: standalone)');
    const syncPlatform = () => {
      setPlatformInfo(
        detectPwaPlatform({
          userAgent: window.navigator.userAgent,
          isStandaloneMatch: standaloneQuery.matches,
          navigatorStandalone: (window.navigator as unknown as { standalone?: boolean }).standalone,
          maxTouchPoints: window.navigator.maxTouchPoints
        })
      );
    };

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      const promptEvent = event as BeforeInstallPromptEvent;
      cachedDeferredPrompt = promptEvent;
      setDeferredPrompt(promptEvent);
    };

    const handleAppInstalled = () => {
      cachedDeferredPrompt = null;
      setDeferredPrompt(null);
      setPlatformInfo((prev) => ({ ...prev, isInstalled: true }));
    };

    syncPlatform();
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    standaloneQuery.addEventListener('change', syncPlatform);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
      standaloneQuery.removeEventListener('change', syncPlatform);
    };
  }, []);

  const install = useCallback(async () => {
    const promptEvent = deferredPrompt || cachedDeferredPrompt;
    if (!promptEvent) return false;
    try {
      await promptEvent.prompt();
      const { outcome } = await promptEvent.userChoice;
      if (outcome === 'accepted') {
        cachedDeferredPrompt = null;
        setDeferredPrompt(null);
        setPlatformInfo((prev) => ({ ...prev, isInstalled: true }));
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }, [deferredPrompt]);

  const isInstallable = Boolean(deferredPrompt);
  const installMode = resolveInstallMode({
    isInstalled: platformInfo.isInstalled,
    hasDeferredPrompt: isInstallable,
    isIOS: platformInfo.isIOS,
    isAndroid: platformInfo.isAndroid
  });

  return {
    isInstallable,
    isInstalled: platformInfo.isInstalled,
    isIOS: platformInfo.isIOS,
    isAndroid: platformInfo.isAndroid,
    platform: platformInfo.platform,
    installMode,
    install
  };
}
