import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  Camera,
  CameraOff,
  CheckCircle2,
  Flashlight,
  FlashlightOff,
  ImageUp,
  Keyboard,
  RefreshCw,
  ScanLine,
  Volume2,
  VolumeX,
  WifiOff,
  XCircle
} from 'lucide-react';
import {
  extractMembershipCodeFromQrPayload,
  scanQrFromDrawableSource,
  scanQrFromImageFile
} from '../../utils/membershipQrScanner';
import {
  EventCheckInResponse,
  EventLiveResponse,
  EventPortalApiError,
  createClientRequestId,
  fetchEventLiveStats,
  submitEventCheckIn
} from './eventPortalApi';

interface EventMobileQrScannerProps {
  eventId: string;
  isOnline: boolean;
  onBackToDashboard: () => void;
  onViewAttendance: (eventId: string) => void;
}

type FeedbackState =
  | { kind: 'idle' }
  | { kind: 'saving'; code: string }
  | {
      kind: 'success';
      title: string;
      code: string;
      memberName: string;
      timestamp: string;
      wardOrLocality: string;
    }
  | {
      kind: 'duplicate';
      title: string;
      code: string;
      memberName: string;
      originalTimestamp: string;
    }
  | {
      kind: 'invalid';
      title: string;
      detail: string;
      code?: string;
    }
  | {
      kind: 'network_error';
      title: string;
      detail: string;
      pendingQrOrCode: string;
      pendingMethod: 'qr_scan' | 'manual_code';
      pendingRequestId: string;
    };

interface BarcodeDetectorLike {
  detect: (source: HTMLVideoElement) => Promise<Array<{ rawValue?: string }>>;
}

type BarcodeDetectorCtor = new (options?: { formats?: string[] }) => BarcodeDetectorLike;

const SAME_CODE_COOLDOWN_MS = 3500;
const DECODE_INTERVAL_MS = 180;

function playToneFeedback(type: 'success' | 'duplicate' | 'error'): void {
  try {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    const now = ctx.currentTime;

    if (type === 'success') {
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.exponentialRampToValueAtTime(1175, now + 0.09);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.start(now);
      osc.stop(now + 0.17);
    } else if (type === 'duplicate') {
      osc.frequency.setValueAtTime(520, now);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.start(now);
      osc.stop(now + 0.23);
    } else {
      osc.frequency.setValueAtTime(280, now);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.start(now);
      osc.stop(now + 0.25);
    }

    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 320);
  } catch {
    // Ignore audio context restrictions on muted devices
  }
}

function triggerHaptic(type: 'success' | 'duplicate' | 'error'): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      if (type === 'success') navigator.vibrate(70);
      else if (type === 'duplicate') navigator.vibrate([50, 50, 50]);
      else navigator.vibrate([120, 60, 120]);
    }
  } catch {
    // Ignore unsupported vibration
  }
}

export const EventMobileQrScanner: React.FC<EventMobileQrScannerProps> = ({
  eventId,
  isOnline,
  onBackToDashboard,
  onViewAttendance
}) => {
  const [eventInfo, setEventInfo] = useState<EventLiveResponse['event'] | null>(null);
  const [totalAttendance, setTotalAttendance] = useState<number>(0);
  const [loadingEvent, setLoadingEvent] = useState(true);
  const [eventError, setEventError] = useState<string | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [startingCamera, setStartingCamera] = useState(false);
  const [cameraMessage, setCameraMessage] = useState<string | null>(null);
  const [cameras, setCameras] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const [feedback, setFeedback] = useState<FeedbackState>({ kind: 'idle' });
  const [manualOpen, setManualOpen] = useState(false);
  const [manualCode, setManualCode] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastDecodeAtRef = useRef<number>(0);
  const startingMutexRef = useRef<boolean>(false);
  const submittingRef = useRef<boolean>(false);
  const recentCodesRef = useRef<Map<string, number>>(new Map());
  const feedbackTimerRef = useRef<number | null>(null);
  const detectorRef = useRef<BarcodeDetectorLike | null>(null);
  const soundEnabledRef = useRef<boolean>(soundEnabled);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  // Initialize optional native BarcodeDetector if available (jsQR always remains universal fallback)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const DetectorCtor = (window as unknown as { BarcodeDetector?: BarcodeDetectorCtor })
        .BarcodeDetector;
      if (typeof DetectorCtor === 'function') {
        try {
          detectorRef.current = new DetectorCtor({ formats: ['qr_code'] });
        } catch {
          detectorRef.current = null;
        }
      }
    }
  }, []);

  const loadEventHeader = useCallback(async () => {
    setLoadingEvent(true);
    setEventError(null);
    try {
      const live = await fetchEventLiveStats(eventId);
      setEventInfo(live.event);
      setTotalAttendance(live.stats.uniqueCheckedIn);
    } catch (err) {
      setEventError(
        err instanceof EventPortalApiError ? err.message : 'Unable to load event details.'
      );
    } finally {
      setLoadingEvent(false);
    }
  }, [eventId]);

  useEffect(() => {
    void loadEventHeader();
  }, [loadEventHeader]);

  const clearFeedbackAutoReset = useCallback(() => {
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
      feedbackTimerRef.current = null;
    }
  }, []);

  const scheduleAutoReady = useCallback(
    (delayMs = 2600) => {
      clearFeedbackAutoReset();
      feedbackTimerRef.current = window.setTimeout(() => {
        setFeedback((curr) => (curr.kind === 'network_error' ? curr : { kind: 'idle' }));
      }, delayMs);
    },
    [clearFeedbackAutoReset]
  );

  const stopCamera = useCallback((reasonMessage?: string) => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    const stream = streamRef.current;
    if (stream) {
      stream.getTracks().forEach((track) => {
        track.onended = null;
        try {
          track.stop();
        } catch {
          // ignore
        }
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      try {
        videoRef.current.pause();
        videoRef.current.srcObject = null;
      } catch {
        // ignore
      }
    }
    setCameraActive(false);
    setTorchSupported(false);
    setTorchOn(false);
    if (reasonMessage) {
      setCameraMessage(reasonMessage);
    }
  }, []);

  // Process a decoded or manually entered code against the server (single-flight lock + idempotency!)
  const processCheckIn = useCallback(
    async (
      rawQrOrCode: string,
      method: 'qr_scan' | 'manual_code',
      overrideRequestId?: string
    ) => {
      if (submittingRef.current) return;
      const trimmed = rawQrOrCode.trim();
      if (!trimmed) return;

      clearFeedbackAutoReset();
      const requestId = overrideRequestId || createClientRequestId();

      if (!navigator.onLine) {
        if (soundEnabledRef.current) playToneFeedback('error');
        triggerHaptic('error');
        setFeedback({
          kind: 'network_error',
          title: 'Attendance Not Saved — Please Retry',
          detail: 'You appear to be offline. Reconnect to mobile data or Wi-Fi and tap Retry.',
          pendingQrOrCode: trimmed,
          pendingMethod: method,
          pendingRequestId: requestId
        });
        return;
      }

      submittingRef.current = true;
      setFeedback({ kind: 'saving', code: trimmed });

      try {
        const res: EventCheckInResponse = await submitEventCheckIn(eventId, {
          qrOrCode: trimmed,
          checkinMethod: method,
          clientRequestId: requestId
        });

        if (typeof res.totalAttendance === 'number') {
          setTotalAttendance(res.totalAttendance);
        }

        if (res.outcome === 'checked_in') {
          if (soundEnabledRef.current) playToneFeedback('success');
          triggerHaptic('success');
          setFeedback({
            kind: 'success',
            title: 'Attendance Recorded',
            code: res.member?.membershipCode || res.membershipCode || trimmed,
            memberName: res.member?.fullName || 'Verified BVA Member',
            timestamp: res.checkedInAtIst || 'Just now',
            wardOrLocality: [res.member?.wardId, res.member?.locality].filter(Boolean).join(' · ')
          });
          scheduleAutoReady(2400);
        } else if (res.outcome === 'duplicate') {
          if (soundEnabledRef.current) playToneFeedback('duplicate');
          triggerHaptic('duplicate');
          setFeedback({
            kind: 'duplicate',
            title: 'Already Checked In',
            code: res.member?.membershipCode || res.membershipCode || trimmed,
            memberName: res.member?.fullName || 'Verified BVA Member',
            originalTimestamp: res.originalCheckedInAtIst || res.message
          });
          scheduleAutoReady(2800);
        } else {
          if (soundEnabledRef.current) playToneFeedback('error');
          triggerHaptic('error');
          setFeedback({
            kind: 'invalid',
            title: res.outcome === 'event_closed' ? 'Event Check-In Closed' : 'Invalid Membership QR',
            detail: res.message,
            code: res.membershipCode
          });
          scheduleAutoReady(2800);
        }
      } catch (err) {
        if (soundEnabledRef.current) playToneFeedback('error');
        triggerHaptic('error');
        setFeedback({
          kind: 'network_error',
          title: 'Attendance Not Saved — Please Retry',
          detail:
            err instanceof EventPortalApiError
              ? err.message
              : 'Network connection failed before the server confirmed attendance.',
          pendingQrOrCode: trimmed,
          pendingMethod: method,
          pendingRequestId: requestId
        });
      } finally {
        submittingRef.current = false;
      }
    },
    [eventId, clearFeedbackAutoReset, scheduleAutoReady]
  );

  // Continuous live frame scanner loop
  const runScanLoop = useCallback(() => {
    const tick = async (timestamp: number) => {
      if (!streamRef.current || !videoRef.current) return;

      if (
        !submittingRef.current &&
        timestamp - lastDecodeAtRef.current >= DECODE_INTERVAL_MS &&
        videoRef.current.readyState >= 2 &&
        videoRef.current.videoWidth > 0
      ) {
        lastDecodeAtRef.current = timestamp;
        const video = videoRef.current;

        let decodedRaw: string | null = null;
        let parsedCode: string | null = null;
        let isUnrelatedQr = false;

        // 1. Optional hardware-accelerated BarcodeDetector (Chrome Android / modern WebKit)
        if (detectorRef.current) {
          try {
            const found = await detectorRef.current.detect(video);
            if (found && found.length > 0 && found[0].rawValue) {
              decodedRaw = found[0].rawValue;
              const parsed = extractMembershipCodeFromQrPayload(decodedRaw);
              if (parsed.ok) {
                parsedCode = parsed.membershipCode;
              } else {
                isUnrelatedQr = true;
              }
            }
          } catch {
            // Fall through smoothly to universal jsQR decoder
          }
        }

        // 2. Mature universal jsQR fallback (works reliably on iPhone Safari + all Android browsers)
        if (!parsedCode && !isUnrelatedQr) {
          const jsQrRes = scanQrFromDrawableSource(
            video,
            video.videoWidth,
            video.videoHeight,
            { fastCameraMode: true }
          );
          if (jsQrRes.ok) {
            parsedCode = jsQrRes.membershipCode;
            decodedRaw = jsQrRes.rawPayload;
          } else if (jsQrRes.reason === 'not-bva-card' || jsQrRes.reason === 'invalid-code') {
            isUnrelatedQr = true;
            decodedRaw = jsQrRes.rawPayload || 'UNKNOWN_QR';
          }
        }

        const dedupeKey = parsedCode || (isUnrelatedQr ? `INVALID:${decodedRaw || ''}` : '');
        if (dedupeKey) {
          const now = Date.now();
          const lastSeen = recentCodesRef.current.get(dedupeKey) || 0;
          if (now - lastSeen >= SAME_CODE_COOLDOWN_MS) {
            recentCodesRef.current.set(dedupeKey, now);
            // Prune stale cooldown entries occasionally
            if (recentCodesRef.current.size > 60) {
              for (const [k, ts] of recentCodesRef.current.entries()) {
                if (now - ts > SAME_CODE_COOLDOWN_MS * 2) recentCodesRef.current.delete(k);
              }
            }
            if (parsedCode) {
              void processCheckIn(parsedCode, 'qr_scan');
            } else if (isUnrelatedQr) {
              void processCheckIn(decodedRaw || 'INVALID_QR', 'qr_scan');
            }
          }
        }
      }

      if (streamRef.current) {
        rafRef.current = window.requestAnimationFrame((t) => {
          void tick(t);
        });
      }
    };

    rafRef.current = window.requestAnimationFrame((t) => {
      void tick(t);
    });
  }, [processCheckIn]);

  // Start rear-facing camera ONLY after explicit user tap
  const startCamera = useCallback(
    async (explicitDeviceId?: string) => {
      if (startingMutexRef.current) return;
      startingMutexRef.current = true;
      setStartingCamera(true);
      setCameraMessage(null);

      try {
        if (!window.isSecureContext && window.location.hostname !== 'localhost') {
          setCameraMessage(
            'Camera scanning requires HTTPS. Open this portal over HTTPS or use Manual Code / Photo below.'
          );
          return;
        }
        if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
          setCameraMessage(
            'Camera access is not supported by this browser. Use Manual Code or Upload Card Photo below.'
          );
          return;
        }

        // Always stop any prior stream cleanly before opening a new stream
        stopCamera();

        const targetDeviceId = explicitDeviceId ?? selectedDeviceId;
        let stream: MediaStream | null = null;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            audio: false,
            video: targetDeviceId
              ? {
                  deviceId: { exact: targetDeviceId },
                  width: { ideal: 1280 },
                  height: { ideal: 720 }
                }
              : {
                  facingMode: { ideal: 'environment' },
                  width: { ideal: 1280 },
                  height: { ideal: 720 }
                }
          });
        } catch {
          // Graceful fallback if rear camera constraint fails on desktop/older phone
          stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: true });
        }

        streamRef.current = stream;
        const videoTrack = stream.getVideoTracks()[0];
        if (videoTrack) {
          videoTrack.onended = () => {
            stopCamera('Camera stream was interrupted. Tap Start Scanning to reconnect.');
          };

          // Detect flashlight/torch capability cleanly
          try {
            const caps =
              typeof videoTrack.getCapabilities === 'function'
                ? (videoTrack.getCapabilities() as MediaTrackCapabilities & { torch?: boolean })
                : null;
            setTorchSupported(Boolean(caps?.torch));
          } catch {
            setTorchSupported(false);
          }

          const settings = typeof videoTrack.getSettings === 'function' ? videoTrack.getSettings() : null;
          if (settings?.deviceId) {
            setSelectedDeviceId(settings.deviceId);
          }
        }

        // Populate available cameras after permission is granted
        if (typeof navigator.mediaDevices.enumerateDevices === 'function') {
          try {
            const devices = await navigator.mediaDevices.enumerateDevices();
            const videoInputs = devices.filter((d) => d.kind === 'videoinput');
            setCameras(videoInputs);
          } catch {
            // ignore
          }
        }

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.muted = true;
          videoRef.current.playsInline = true;
          await videoRef.current.play();
        }

        setCameraActive(true);
        runScanLoop();
      } catch (err) {
        stopCamera();
        const name = err instanceof DOMException ? err.name : '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          setCameraMessage(
            'Camera permission was denied. Allow camera access in Safari/Chrome settings, then tap Retry Camera — or use Manual Code below.'
          );
        } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
          setCameraMessage(
            'No camera was detected on this device. Use Manual Code or Upload Card Photo below.'
          );
        } else {
          setCameraMessage(
            'Unable to start camera. Ensure no other app is using the camera, then tap Retry Camera.'
          );
        }
      } finally {
        startingMutexRef.current = false;
        setStartingCamera(false);
      }
    },
    [selectedDeviceId, stopCamera, runScanLoop]
  );

  const toggleTorch = async () => {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track || !torchSupported) return;
    const next = !torchOn;
    try {
      await track.applyConstraints({
        advanced: [{ torch: next } as MediaTrackConstraintSet]
      });
      setTorchOn(next);
    } catch {
      setTorchSupported(false);
    }
  };

  // Lifecycle cleanup: backgrounding (iOS Safari freezes streams when backgrounded), orientation, unmount
  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.hidden && streamRef.current) {
        stopCamera('Camera paused when app moved to background. Tap Start Scanning to resume.');
      }
    };
    const onPageHide = () => {
      stopCamera();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pagehide', onPageHide);
      clearFeedbackAutoReset();
      stopCamera();
    };
  }, [stopCamera, clearFeedbackAutoReset]);

  useEffect(() => {
    if (!isOnline) {
      stopCamera();
    }
  }, [isOnline, stopCamera]);

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualCode.trim()) return;
    const val = manualCode.trim();
    setManualCode('');
    await processCheckIn(val, 'manual_code');
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const scan = await scanQrFromImageFile(file);
      if (scan.ok) {
        await processCheckIn(scan.membershipCode, 'qr_scan');
      } else {
        if (soundEnabledRef.current) playToneFeedback('error');
        triggerHaptic('error');
        setFeedback({
          kind: 'invalid',
          title: 'Invalid Membership QR',
          detail:
            scan.reason === 'no-qr-found'
              ? 'No QR code could be detected in that image. Try a clearer close-up photo.'
              : 'The QR code in this photo is not a valid BVA Membership Card.'
        });
      }
    } finally {
      setUploadingPhoto(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto px-3.5 sm:px-4 py-3 space-y-3.5 pb-12 pb-safe">
      {/* Compact Sticky Event Scanner Header */}
      <div className="bg-[#0A1B42] text-white rounded-2xl px-4 py-3 border border-[#F2CA52]/50 shadow-sm flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onBackToDashboard();
            }}
            aria-label="Back to Dashboard"
            className="w-11 h-11 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5 text-white" aria-hidden="true" />
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span
                className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-wider ${
                  eventInfo?.status === 'open'
                    ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/40'
                    : 'bg-amber-500/25 text-amber-200 border border-amber-400/40'
                }`}
              >
                {eventInfo?.status || (loadingEvent ? 'LOADING' : 'EVENT')}
              </span>
              <span className="text-[10px] font-mono text-[#F2CA52] truncate">{eventId}</span>
            </div>
            <h2 className="text-sm font-extrabold text-white truncate">
              {eventInfo?.title || (loadingEvent ? 'Loading Event…' : 'Event Scanner')}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="bg-white/12 rounded-xl px-3 py-1.5 text-center border border-white/15">
            <p className="text-[9px] font-bold uppercase tracking-wider text-[#F2CA52]">Checked In</p>
            <p
              data-testid="scanner-attendance-count"
              className="text-lg font-black tabular-nums leading-tight text-white"
            >
              {totalAttendance}
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              stopCamera();
              onViewAttendance(eventId);
            }}
            aria-label="View Live Attendance"
            className="w-11 h-11 rounded-xl bg-[#FFF033] text-[#0A1B42] hover:bg-[#F2CA52] flex items-center justify-center shrink-0 cursor-pointer"
          >
            <BarChart3 className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {eventError && (
        <div
          role="alert"
          className="rounded-xl bg-red-50 border border-red-300 px-3.5 py-3 text-xs font-semibold text-red-800 flex items-center justify-between gap-2"
        >
          <span>{eventError}</span>
          <button
            type="button"
            onClick={() => void loadEventHeader()}
            className="min-h-[36px] px-3 rounded-lg bg-red-700 text-white text-xs font-bold cursor-pointer shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {/* HIGH-CONTRAST LIVE SCAN RESULT BANNER (Green / Amber / Red / Network Retry) */}
      <div aria-live="assertive" data-testid="scanner-feedback-banner">
        {feedback.kind === 'saving' && (
          <div className="rounded-2xl bg-[#073997] text-white px-4 py-3.5 border border-[#F2CA52]/60 flex items-center gap-3 shadow-sm">
            <RefreshCw className="w-5 h-5 text-[#FFF033] animate-spin shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-sm font-extrabold">Verifying Membership…</p>
              <p className="text-xs text-slate-200 font-mono truncate">{feedback.code}</p>
            </div>
          </div>
        )}

        {feedback.kind === 'success' && (
          <div className="rounded-2xl bg-emerald-600 text-white px-4 py-4 border-2 border-emerald-300 shadow-md space-y-1">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-6 h-6 text-white shrink-0" aria-hidden="true" />
              <p className="text-base font-black tracking-tight">{feedback.title}</p>
            </div>
            <p className="text-sm font-extrabold text-emerald-50">
              {feedback.memberName} · <span className="font-mono">{feedback.code}</span>
            </p>
            <p className="text-xs font-medium text-emerald-100">
              Checked in at {feedback.timestamp}
              {feedback.wardOrLocality ? ` · ${feedback.wardOrLocality}` : ''}
            </p>
          </div>
        )}

        {feedback.kind === 'duplicate' && (
          <div className="rounded-2xl bg-amber-500 text-[#0A1B42] px-4 py-4 border-2 border-amber-200 shadow-md space-y-1">
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="w-6 h-6 text-[#0A1B42] shrink-0" aria-hidden="true" />
              <p className="text-base font-black tracking-tight">{feedback.title}</p>
            </div>
            <p className="text-sm font-extrabold">
              {feedback.memberName} · <span className="font-mono">{feedback.code}</span>
            </p>
            <p className="text-xs font-bold text-[#0A1B42]/85">
              Original check-in: {feedback.originalTimestamp}
            </p>
          </div>
        )}

        {feedback.kind === 'invalid' && (
          <div className="rounded-2xl bg-red-600 text-white px-4 py-4 border-2 border-red-300 shadow-md space-y-1">
            <div className="flex items-center gap-2.5">
              <XCircle className="w-6 h-6 text-white shrink-0" aria-hidden="true" />
              <p className="text-base font-black tracking-tight">{feedback.title}</p>
            </div>
            <p className="text-xs font-semibold text-red-50">{feedback.detail}</p>
          </div>
        )}

        {feedback.kind === 'network_error' && (
          <div className="rounded-2xl bg-red-900 text-white px-4 py-4 border-2 border-amber-300 shadow-md space-y-2.5">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-6 h-6 text-[#FFF033] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-base font-black tracking-tight text-[#FFF033]">
                  {feedback.title}
                </p>
                <p className="text-xs text-red-100 mt-0.5">{feedback.detail}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                void processCheckIn(
                  feedback.pendingQrOrCode,
                  feedback.pendingMethod,
                  feedback.pendingRequestId
                )
              }
              className="w-full min-h-[46px] rounded-xl bg-[#FFF033] text-[#0A1B42] font-black text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              <span>Retry Saving {feedback.pendingQrOrCode}</span>
            </button>
          </div>
        )}

        {feedback.kind === 'idle' && !isOnline && (
          <div
            role="status"
            data-testid="event-scanner-offline-notice"
            className="rounded-xl bg-amber-50 border border-amber-300 px-3.5 py-3 flex items-start gap-2.5 text-amber-950"
          >
            <WifiOff className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="text-xs font-extrabold">Connect to internet for scanning</p>
              <p className="text-[11px] text-amber-900 mt-0.5">
                Event QR scanning and live attendance check-in require mobile data or Wi-Fi.
              </p>
            </div>
          </div>
        )}

        {feedback.kind === 'idle' && isOnline && (
          <div className="rounded-xl bg-white border border-slate-200 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs text-slate-600">
            <span className="font-semibold">
              {cameraActive
                ? 'Ready — hold a BVA Membership QR inside the gold frame'
                : 'Tap Start Scanning below to open the rear camera'}
            </span>
          </div>
        )}
      </div>

      {/* LARGE MOBILE CAMERA VIEWPORT */}
      <div className="bg-[#081533] rounded-2xl overflow-hidden border-2 border-[#0A1B42] shadow-md">
        <div className="relative w-full aspect-[4/3] sm:aspect-[16/10] bg-[#081533] flex items-center justify-center overflow-hidden">
          <video
            ref={videoRef}
            playsInline
            muted
            autoPlay
            className={`w-full h-full object-cover ${cameraActive ? 'opacity-100' : 'opacity-0'}`}
          />

          {/* Gold QR Framing Guide */}
          {cameraActive && (
            <div
              className="pointer-events-none absolute inset-0 flex items-center justify-center p-6"
              aria-hidden="true"
            >
              <div className="relative w-56 h-56 sm:w-64 sm:h-64 max-w-[78%] max-h-[82%]">
                <span className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-[#FFF033] rounded-tl-xl" />
                <span className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-[#FFF033] rounded-tr-xl" />
                <span className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-[#FFF033] rounded-bl-xl" />
                <span className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-[#FFF033] rounded-br-xl" />
                <span className="bva-qr-scanline absolute left-3 right-3 h-0.5 bg-[#FFF033] shadow-[0_0_10px_#FFF033]" />
              </div>
            </div>
          )}

          {/* Idle / Permission / Interruption Overlay */}
          {!cameraActive && (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6 space-y-3">
              <div className="w-16 h-16 rounded-2xl bg-[#073997] border border-[#F2CA52]/60 flex items-center justify-center text-[#FFF033] shadow-sm">
                <Camera className="w-8 h-8" aria-hidden="true" />
              </div>
              <p className="text-sm font-extrabold text-white max-w-xs">
                {cameraMessage || 'Rear Camera QR Scanner Ready'}
              </p>
              <p className="text-xs text-slate-300 max-w-xs">
                Works continuously on iPhone Safari & Android Chrome without closing between scans.
              </p>
            </div>
          )}
        </div>

        {/* Camera Action Controls */}
        <div className="p-3.5 bg-[#0A1B42] space-y-2.5">
          <div className="flex items-center gap-2">
            {!cameraActive ? (
              <button
                type="button"
                disabled={startingCamera || !isOnline}
                onClick={() => void startCamera()}
                data-testid="scanner-start-camera-btn"
                className="flex-1 min-h-[52px] px-4 rounded-xl bg-[#FFF033] hover:bg-[#F2CA52] disabled:opacity-60 text-[#0A1B42] font-black text-base flex items-center justify-center gap-2 cursor-pointer shadow-xs"
              >
                <ScanLine className="w-5 h-5" aria-hidden="true" />
                <span>
                  {!isOnline
                    ? 'Connect to Internet for Scanning'
                    : startingCamera
                    ? 'Starting Camera…'
                    : cameraMessage
                    ? 'Retry Camera'
                    : 'Start Scanning'}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => stopCamera()}
                data-testid="scanner-stop-camera-btn"
                className="flex-1 min-h-[52px] px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white font-extrabold text-base flex items-center justify-center gap-2 cursor-pointer"
              >
                <CameraOff className="w-5 h-5" aria-hidden="true" />
                <span>Stop Scanning</span>
              </button>
            )}

            {torchSupported && cameraActive && (
              <button
                type="button"
                onClick={() => void toggleTorch()}
                aria-label={torchOn ? 'Turn flashlight off' : 'Turn flashlight on'}
                className={`w-[52px] h-[52px] rounded-xl flex items-center justify-center shrink-0 cursor-pointer border ${
                  torchOn
                    ? 'bg-[#FFF033] text-[#0A1B42] border-[#FFF033]'
                    : 'bg-white/10 text-white border-white/20'
                }`}
              >
                {torchOn ? (
                  <FlashlightOff className="w-5 h-5" aria-hidden="true" />
                ) : (
                  <Flashlight className="w-5 h-5" aria-hidden="true" />
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => setSoundEnabled((prev) => !prev)}
              aria-label={soundEnabled ? 'Mute scan sound' : 'Enable scan sound'}
              className="w-[52px] h-[52px] rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 flex items-center justify-center shrink-0 cursor-pointer"
            >
              {soundEnabled ? (
                <Volume2 className="w-5 h-5 text-[#FFF033]" aria-hidden="true" />
              ) : (
                <VolumeX className="w-5 h-5 text-slate-300" aria-hidden="true" />
              )}
            </button>
          </div>

          {/* Camera Selector when multiple cameras exist */}
          {cameras.length > 1 && (
            <div>
              <label htmlFor="scanner-camera-select" className="sr-only">
                Select Camera
              </label>
              <select
                id="scanner-camera-select"
                value={selectedDeviceId}
                onChange={(e) => {
                  const id = e.target.value;
                  setSelectedDeviceId(id);
                  if (cameraActive) void startCamera(id);
                }}
                className="w-full min-h-[44px] px-3 rounded-xl bg-white/10 text-white text-xs font-semibold border border-white/20 focus:outline-none focus:ring-2 focus:ring-[#FFF033]"
              >
                {cameras.map((cam, idx) => (
                  <option key={cam.deviceId || idx} value={cam.deviceId} className="text-[#0A1B42]">
                    {cam.label || `Camera ${idx + 1}`}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Fallback Controls: Manual Membership Code + Upload Card Photo */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
        <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => setManualOpen((prev) => !prev)}
            data-testid="scanner-toggle-manual-btn"
            className={`min-h-[46px] px-3 rounded-xl text-xs font-extrabold border flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
              manualOpen
                ? 'bg-[#073997] text-white border-[#073997]'
                : 'bg-[#FAF9F5] text-[#0A1B42] border-slate-200 hover:bg-slate-100'
            }`}
          >
            <Keyboard className="w-4 h-4" aria-hidden="true" />
            <span>Manual Code</span>
          </button>

          <label className="min-h-[46px] px-3 rounded-xl text-xs font-extrabold bg-[#FAF9F5] hover:bg-slate-100 text-[#0A1B42] border border-slate-200 flex items-center justify-center gap-1.5 cursor-pointer">
            <ImageUp className="w-4 h-4 text-[#073997]" aria-hidden="true" />
            <span>{uploadingPhoto ? 'Reading QR…' : 'Scan Card Photo'}</span>
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handlePhotoUpload}
              disabled={uploadingPhoto}
              className="sr-only"
            />
          </label>
        </div>

        {manualOpen && (
          <form onSubmit={handleManualSubmit} className="flex items-center gap-2 pt-1">
            <label htmlFor="manual-membership-code" className="sr-only">
              Membership Code
            </label>
            <input
              id="manual-membership-code"
              type="text"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              placeholder="e.g. BVA-1P22N"
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              data-testid="scanner-manual-input"
              className="flex-1 min-w-0 min-h-[48px] px-3.5 rounded-xl border border-slate-300 text-base font-mono uppercase text-[#0A1B42] focus:outline-none focus:ring-2 focus:ring-[#073997]"
            />
            <button
              type="submit"
              data-testid="scanner-manual-submit"
              className="min-h-[48px] px-4 rounded-xl bg-[#073997] hover:bg-[#0A1B42] text-white font-extrabold text-sm shrink-0 cursor-pointer"
            >
              Check In
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default EventMobileQrScanner;
