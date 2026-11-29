import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  CameraOff,
  CheckCircle2,
  Flashlight,
  ImageUp,
  Loader2,
  QrCode,
  RefreshCw,
  ScanLine
} from 'lucide-react';
import { Lang } from '../../data/dossier/types';
import {
  extractMembershipCodeFromQrPayload,
  scanQrFromDrawableSource,
  scanQrFromImageFile
} from '../../utils/membershipQrScanner';

interface BvaQrScannerPanelProps {
  currentLang: Lang;
  prefersReducedMotion?: boolean;
  onCodeDetected: (membershipCode: string) => void;
}

type ScannerMode = 'camera' | 'image';
type CameraState = 'idle' | 'requesting' | 'active' | 'denied' | 'unavailable';

interface ScanFeedback {
  type: 'idle' | 'scanning' | 'detected' | 'error';
  message: string;
  detectedCode?: string;
}

interface BarcodeDetectorLike {
  detect(source: ImageBitmapSource): Promise<Array<{ rawValue?: string }>>;
}

declare global {
  interface Window {
    BarcodeDetector?: new (options?: { formats?: string[] }) => BarcodeDetectorLike;
  }
}

export const BvaQrScannerPanel: React.FC<BvaQrScannerPanelProps> = ({
  currentLang,
  prefersReducedMotion = false,
  onCodeDetected
}) => {
  const [mode, setMode] = useState<ScannerMode>('camera');
  const [cameraState, setCameraState] = useState<CameraState>('idle');
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [torchSupported, setTorchSupported] = useState<boolean>(false);
  const [torchOn, setTorchOn] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [uploadedPreviewUrl, setUploadedPreviewUrl] = useState<string>('');
  const [feedback, setFeedback] = useState<ScanFeedback>({
    type: 'idle',
    message: ''
  });

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanTimerRef = useRef<number | null>(null);
  const isScanningFrameRef = useRef<boolean>(false);
  const detectorRef = useRef<BarcodeDetectorLike | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);

  const tr = useCallback(
    (en: string, mr: string, hi: string) =>
      currentLang === 'mr' ? mr : currentLang === 'hi' ? hi : en,
    [currentLang]
  );

  const stopCameraStream = useCallback(() => {
    if (scanTimerRef.current !== null) {
      window.clearInterval(scanTimerRef.current);
      scanTimerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    isScanningFrameRef.current = false;
    setTorchSupported(false);
    setTorchOn(false);
    setCameraState((prev) => (prev === 'active' || prev === 'requesting' ? 'idle' : prev));
  }, []);

  // Clean up camera tracks and preview blob URL on unmount
  useEffect(() => {
    return () => {
      stopCameraStream();
    };
  }, [stopCameraStream]);

  useEffect(() => {
    return () => {
      if (uploadedPreviewUrl) {
        URL.revokeObjectURL(uploadedPreviewUrl);
      }
    };
  }, [uploadedPreviewUrl]);

  const handleValidCodeFound = useCallback(
    (code: string) => {
      stopCameraStream();
      setFeedback({
        type: 'detected',
        detectedCode: code,
        message: tr(
          `BVA Card QR verified: ${code}. Loading saved card…`,
          `बविआ ओळखपत्र QR वाचला गेला: ${code}. जतन ओळखपत्र उघडत आहे…`,
          `बविआ कार्ड QR पढ़ा गया: ${code}। सहेजा गया कार्ड लोड हो रहा है…`
        )
      });
      onCodeDetected(code);
    },
    [onCodeDetected, stopCameraStream, tr]
  );

  const reportPayloadRejection = useCallback(
    (reason: 'no-qr-found' | 'not-bva-card' | 'invalid-code' | 'decode-error') => {
      if (reason === 'not-bva-card') {
        setFeedback({
          type: 'error',
          message: tr(
            'This QR code does not belong to a Bahujan Vikas Aaghadi membership card.',
            'हा QR कोड बहुजन विकास आघाडी सदस्य ओळखपत्राचा नाही.',
            'यह QR कोड बहुजन विकास आघाडी सदस्य पहचान पत्र का नहीं है।'
          )
        });
        return;
      }
      if (reason === 'invalid-code') {
        setFeedback({
          type: 'error',
          message: tr(
            'The scanned QR contains an unrecognized or incomplete BVA membership number.',
            'स्कॅन केलेल्या QR मधील बविआ सदस्य क्रमांक अपूर्ण किंवा अमान्य आहे.',
            'स्कैन किए गए QR में बविआ सदस्य क्रमांक अधूरा या अमान्य है।'
          )
        });
        return;
      }
      if (reason === 'decode-error') {
        setFeedback({
          type: 'error',
          message: tr(
            'Could not read this image file. Please choose a clear PNG, JPEG, or WebP image.',
            'ही प्रतिमा वाचता आली नाही. कृपया स्पष्ट PNG, JPEG किंवा WebP प्रतिमा निवडा.',
            'यह छवि फ़ाइल पढ़ी नहीं जा सकी। कृपया स्पष्ट PNG, JPEG या WebP छवि चुनें।'
          )
        });
        return;
      }
      setFeedback({
        type: 'error',
        message: tr(
          'No QR code detected. Please upload or point at the Back side of the BVA card where the white QR square is printed.',
          'QR कोड सापडला नाही. कृपया बविआ ओळखपत्राची मागील बाजू (जिथे पांढरा QR चौकोन आहे) स्कॅन किंवा अपलोड करा.',
          'कोई QR कोड नहीं मिला। कृपया बविआ कार्ड के पिछले हिस्से (जहाँ सफ़ेद QR बॉक्स है) को स्कैन या अपलोड करें।'
        )
      });
    },
    [tr]
  );

  const runCameraScanTick = useCallback(async () => {
    const video = videoRef.current;
    if (!video || video.readyState < 2 || !video.videoWidth || isScanningFrameRef.current) {
      return;
    }
    isScanningFrameRef.current = true;
    try {
      // 1. Prefer hardware-accelerated native BarcodeDetector if available
      if (detectorRef.current) {
        try {
          const hits = await detectorRef.current.detect(video);
          for (const hit of hits) {
            if (!hit.rawValue) continue;
            const parsed = extractMembershipCodeFromQrPayload(hit.rawValue);
            if (parsed.ok) {
              handleValidCodeFound(parsed.membershipCode);
              return;
            }
            if (parsed.reason === 'not-bva-card' || parsed.reason === 'invalid-code') {
              reportPayloadRejection(parsed.reason);
              return;
            }
          }
        } catch {
          // Fall through cleanly to jsQR multi-pass frame decoder
        }
      }

      // 2. Universal multi-pass jsQR fallback (works in Firefox, Safari, Chrome, Edge)
      const result = scanQrFromDrawableSource(video, video.videoWidth, video.videoHeight, {
        fastCameraMode: true
      });
      if (result.ok) {
        handleValidCodeFound(result.membershipCode);
      } else if (result.reason === 'not-bva-card' || result.reason === 'invalid-code') {
        reportPayloadRejection(result.reason);
      }
    } finally {
      isScanningFrameRef.current = false;
    }
  }, [handleValidCodeFound, reportPayloadRejection]);

  const startCamera = useCallback(
    async (requestedFacing: 'environment' | 'user' = facingMode) => {
      stopCameraStream();
      setFeedback({ type: 'idle', message: '' });

      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        setCameraState('unavailable');
        setFeedback({
          type: 'error',
          message: tr(
            'Live camera access is unavailable in this browser. Use "Scan Card Image" to scan a downloaded card PNG or photo.',
            'या ब्राउझरमध्ये थेट कॅमेरा उपलब्ध नाही. डाउनलोड केलेले ओळखपत्र किंवा फोटो स्कॅन करण्यासाठी "ओळखपत्र इमेज स्कॅन" वापरा.',
            'इस ब्राउज़र में लाइव कैमरा उपलब्ध नहीं है। डाउनलोड कार्ड या फोटो स्कैन करने के लिए "कार्ड इमेज स्कैन" का उपयोग करें।'
          )
        });
        return;
      }

      setCameraState('requesting');

      try {
        // Initialize native BarcodeDetector once if supported
        if (!detectorRef.current && typeof window !== 'undefined' && window.BarcodeDetector) {
          try {
            detectorRef.current = new window.BarcodeDetector({ formats: ['qr_code'] });
          } catch {
            detectorRef.current = null;
          }
        }

        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: { ideal: requestedFacing },
              width: { ideal: 1280 },
              height: { ideal: 720 }
            },
            audio: false
          });
        } catch {
          // Fallback to any available video device if facingMode constraint isn't matched
          stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false
          });
        }

        streamRef.current = stream;
        const videoTrack = stream.getVideoTracks()[0];
        if (videoTrack && typeof videoTrack.getCapabilities === 'function') {
          const caps = videoTrack.getCapabilities() as MediaTrackCapabilities & {
            torch?: boolean;
          };
          setTorchSupported(Boolean(caps?.torch));
        }

        setCameraState('active');

        // Attach stream on next tick once <video> is mounted
        window.requestAnimationFrame(async () => {
          const videoEl = videoRef.current;
          if (!videoEl || !streamRef.current) return;
          videoEl.srcObject = streamRef.current;
          try {
            await videoEl.play();
          } catch {
            // Autoplay fallback handled by muted + playsInline
          }
          scanTimerRef.current = window.setInterval(() => {
            void runCameraScanTick();
          }, 190);
        });
      } catch (err) {
        const errName = err instanceof DOMException ? err.name : '';
        if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
          setCameraState('denied');
          setFeedback({
            type: 'error',
            message: tr(
              'Camera permission was denied. Allow camera access in your browser, or switch to "Scan Card Image" to upload the Back Card PNG.',
              'कॅमेरा परवानगी नाकारली गेली. ब्राउझरमध्ये कॅमेरा परवानगी द्या किंवा मागील बाजूचे PNG अपलोड करण्यासाठी "ओळखपत्र इमेज स्कॅन" निवडा.',
              'कैमरा अनुमति अस्वीकृत हुई। ब्राउज़र में कैमरा अनुमति दें या पिछली कार्ड छवि अपलोड करने के लिए "कार्ड इमेज स्कैन" चुनें।'
            )
          });
        } else {
          setCameraState('unavailable');
          setFeedback({
            type: 'error',
            message: tr(
              'No live camera was detected on this device. Switch to "Scan Card Image" to scan your downloaded BVA card PNG or photo.',
              'या डिव्हाइसवर थेट कॅमेरा आढळला नाही. डाउनलोड केलेले बविआ ओळखपत्र किंवा फोटो स्कॅन करण्यासाठी "ओळखपत्र इमेज स्कॅन" निवडा.',
              'इस डिवाइस पर लाइव कैमरा नहीं मिला। अपना डाउनलोड बविआ कार्ड PNG या फोटो स्कैन करने के लिए "कार्ड इमेज स्कैन" चुनें।'
            )
          });
        }
      }
    },
    [facingMode, runCameraScanTick, stopCameraStream, tr]
  );

  const handleToggleTorch = async () => {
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

  const handleSwitchCamera = () => {
    const nextFacing = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(nextFacing);
    if (cameraState === 'active') {
      void startCamera(nextFacing);
    }
  };

  const processUploadedQrImage = async (file: File) => {
    stopCameraStream();
    setMode('image');
    setFeedback({
      type: 'scanning',
      message: tr(
        'Scanning card image for BVA QR code…',
        'ओळखपत्र प्रतिमेमध्ये बविआ QR कोड शोधत आहे…',
        'कार्ड छवि में बविआ QR कोड स्कैन किया जा रहा है…'
      )
    });

    if (uploadedPreviewUrl) {
      URL.revokeObjectURL(uploadedPreviewUrl);
    }
    const preview = URL.createObjectURL(file);
    setUploadedPreviewUrl(preview);

    const result = await scanQrFromImageFile(file);
    if (result.ok) {
      handleValidCodeFound(result.membershipCode);
    } else {
      reportPayloadRejection(result.reason);
    }
  };

  const handleImageInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processUploadedQrImage(file);
    // Reset input so re-selecting the same image triggers onChange cleanly
    e.target.value = '';
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      await processUploadedQrImage(file);
    }
  };

  return (
    <div
      data-testid="bva-qr-scanner-panel"
      className="rounded-xl border border-[#073997]/20 bg-[#FAF9F5] p-4 sm:p-5 space-y-4"
    >
      {/* Header + Mode Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-[#073997] text-[#F2CA52] flex items-center justify-center shrink-0">
            <QrCode className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h4 className="text-sm sm:text-base font-extrabold text-[#0A1B42] font-marathi">
              {tr(
                'Scan BVA Membership Card QR',
                'बविआ ओळखपत्र QR स्कॅन करा',
                'बविआ सदस्य कार्ड QR स्कैन करें'
              )}
            </h4>
            <p className="text-xs text-slate-600 leading-snug">
              {tr(
                'Point your camera at the back of a printed card, or upload the downloaded Back Card PNG to verify instantly.',
                'छापील ओळखपत्राच्या मागील बाजूवर कॅमेरा धरा किंवा डाउनलोड केलेले मागील बाजूचे PNG अपलोड करून तत्काळ तपासा.',
                'प्रिंटेड कार्ड के पिछले हिस्से पर कैमरा रखें, या तुरंत जांचने के लिए डाउनलोड किया गया पिछला कार्ड PNG अपलोड करें।'
              )}
            </p>
          </div>
        </div>

        {/* Mode Toggle: Live Camera vs Card Image Upload */}
        <div
          className="inline-flex items-center p-1 rounded-lg bg-white border border-slate-200 self-start sm:self-center shrink-0"
          role="group"
          aria-label={tr('QR scan mode', 'QR स्कॅन पद्धत', 'QR स्कैन विधि')}
        >
          <button
            type="button"
            data-testid="qr-mode-camera-btn"
            aria-pressed={mode === 'camera'}
            onClick={() => {
              setMode('camera');
              setFeedback({ type: 'idle', message: '' });
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] rounded-md text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              mode === 'camera'
                ? 'bg-[#073997] text-white'
                : 'text-[#0A1B42] hover:bg-slate-100'
            }`}
          >
            <Camera className="w-3.5 h-3.5 shrink-0" />
            <span>{tr('Live Camera', 'थेट कॅमेरा', 'लाइव कैमरा')}</span>
          </button>

          <button
            type="button"
            data-testid="qr-mode-image-btn"
            aria-pressed={mode === 'image'}
            onClick={() => {
              stopCameraStream();
              setMode('image');
              setFeedback({ type: 'idle', message: '' });
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] rounded-md text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              mode === 'image'
                ? 'bg-[#073997] text-white'
                : 'text-[#0A1B42] hover:bg-slate-100'
            }`}
          >
            <ImageUp className="w-3.5 h-3.5 shrink-0" />
            <span>{tr('Scan Card Image', 'इमेज स्कॅन', 'इमेज स्कैन')}</span>
          </button>
        </div>
      </div>

      {/* MODE 1: LIVE CAMERA SCANNER */}
      {mode === 'camera' && (
        <div className="space-y-3">
          {cameraState === 'active' ? (
            <div className="space-y-3">
              <div className="relative w-full max-w-[460px] mx-auto aspect-[4/3] rounded-xl overflow-hidden bg-[#061333] border-2 border-[#073997]">
                <video
                  ref={videoRef}
                  muted
                  playsInline
                  autoPlay
                  className="w-full h-full object-cover"
                />

                {/* Viewfinder Targeting Reticle */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 flex items-center justify-center"
                >
                  <div className="relative w-52 h-52 sm:w-56 sm:h-56">
                    <span className="absolute top-0 left-0 w-7 h-7 border-t-[3px] border-l-[3px] border-[#F2CA52] rounded-tl-lg" />
                    <span className="absolute top-0 right-0 w-7 h-7 border-t-[3px] border-r-[3px] border-[#F2CA52] rounded-tr-lg" />
                    <span className="absolute bottom-0 left-0 w-7 h-7 border-b-[3px] border-l-[3px] border-[#F2CA52] rounded-bl-lg" />
                    <span className="absolute bottom-0 right-0 w-7 h-7 border-b-[3px] border-r-[3px] border-[#F2CA52] rounded-br-lg" />
                    {!prefersReducedMotion && (
                      <div className="bva-qr-scanline absolute left-2 right-2 h-0.5 bg-[#F2CA52]/90 shadow-[0_0_10px_rgba(242,202,82,0.85)]" />
                    )}
                  </div>
                </div>

                <div className="absolute bottom-2.5 inset-x-3 text-center">
                  <span className="inline-block px-3 py-1 rounded-md bg-[#0A1B42]/80 text-white text-[11px] font-semibold">
                    {tr(
                      'Align the white QR square from the back of the BVA card',
                      'बविआ ओळखपत्राच्या मागील बाजूचा पांढरा QR चौकोन फ्रेममध्ये धरा',
                      'बविआ कार्ड के पीछे का सफ़ेद QR बॉक्स फ्रेम के अंदर रखें'
                    )}
                  </span>
                </div>
              </div>

              {/* Camera Controls */}
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  data-testid="qr-stop-camera-btn"
                  onClick={stopCameraStream}
                  className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[42px] rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                >
                  <CameraOff className="w-4 h-4" />
                  <span>{tr('Stop Camera', 'कॅमेरा बंद करा', 'कैमरा बंद करें')}</span>
                </button>

                <button
                  type="button"
                  onClick={handleSwitchCamera}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[42px] rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-[#0A1B42] text-xs font-bold cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{tr('Flip Camera', 'कॅमेरा बदला', 'कैमरा बदलें')}</span>
                </button>

                {torchSupported && (
                  <button
                    type="button"
                    onClick={() => void handleToggleTorch()}
                    aria-pressed={torchOn}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[42px] rounded-lg border text-xs font-bold cursor-pointer ${
                      torchOn
                        ? 'bg-[#FFF033] border-amber-400 text-[#0A1B42]'
                        : 'bg-white border-slate-300 hover:bg-slate-50 text-[#0A1B42]'
                    }`}
                  >
                    <Flashlight className="w-3.5 h-3.5" />
                    <span>{tr('Flash', 'फ्लॅश', 'फ़्लैश')}</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-[#073997]/30 bg-white p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3 text-center sm:text-left">
                <div className="w-11 h-11 rounded-xl bg-[#073997]/10 text-[#073997] flex items-center justify-center shrink-0">
                  <ScanLine className="w-6 h-6" aria-hidden="true" />
                </div>
                <div className="space-y-0.5">
                  <p className="text-sm font-bold text-[#0A1B42]">
                    {tr(
                      'Ready to scan with your device camera',
                      'तुमच्या डिव्हाइस कॅमेऱ्याने स्कॅन करण्यासाठी सज्ज',
                      'अपने डिवाइस कैमरे से स्कैन करने के लिए तैयार'
                    )}
                  </p>
                  <p className="text-xs text-slate-500">
                    {tr(
                      'Camera frames are decoded locally on your device and never uploaded.',
                      'कॅमेरा फ्रेम तुमच्या डिव्हाइसवरच वाचली जाते; कोणताही व्हिडिओ अपलोड केला जात नाही.',
                      'कैमरा फ्रेम आपके डिवाइस पर ही पढ़ी जाती है; कोई वीडियो अपलोड नहीं होता।'
                    )}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  data-testid="qr-start-camera-btn"
                  disabled={cameraState === 'requesting'}
                  onClick={() => void startCamera(facingMode)}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-[#073997] hover:bg-[#0A1B42] disabled:opacity-60 text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap"
                >
                  {cameraState === 'requesting' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Camera className="w-4 h-4" />
                  )}
                  <span>
                    {cameraState === 'requesting'
                      ? tr('Opening Camera…', 'कॅमेरा सुरू होत आहे…', 'कैमरा खुल रहा है…')
                      : tr('Start Live Camera', 'थेट कॅमेरा सुरू करा', 'लाइव कैमरा शुरू करें')}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setMode('image')}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-300 bg-[#FAF9F5] hover:bg-slate-100 text-[#0A1B42] text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <ImageUp className="w-4 h-4 text-[#073997]" />
                  <span>{tr('Or Upload Card PNG', 'किंवा कार्ड PNG अपलोड करा', 'या कार्ड PNG अपलोड करें')}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* MODE 2: SCAN FROM DOWNLOADED CARD PNG / PHOTO / SCREENSHOT */}
      {mode === 'image' && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => void handleDrop(e)}
          className={`rounded-xl border-2 border-dashed p-5 transition-colors bg-white ${
            isDragging
              ? 'border-[#073997] bg-[#073997]/5'
              : 'border-slate-300 hover:border-[#073997]/50'
          }`}
        >
          <input
            ref={imageInputRef}
            id="bva-qr-image-upload"
            data-testid="qr-image-file-input"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => void handleImageInputChange(e)}
            className="sr-only"
          />

          <div className="flex flex-col sm:flex-row items-center gap-4 justify-between">
            <div className="flex items-center gap-3.5">
              {uploadedPreviewUrl ? (
                <img
                  src={uploadedPreviewUrl}
                  alt={tr('Scanned card preview', 'स्कॅन केलेल्या ओळखपत्राचा नमुना', 'स्कैन किए गए कार्ड का पूर्वावलोकन')}
                  className="w-20 h-14 rounded-lg object-cover border border-slate-200 shrink-0"
                />
              ) : (
                <div className="w-12 h-12 rounded-xl bg-[#073997]/10 text-[#073997] flex items-center justify-center shrink-0">
                  <ImageUp className="w-6 h-6" aria-hidden="true" />
                </div>
              )}

              <div className="space-y-0.5 text-center sm:text-left">
                <p className="text-sm font-bold text-[#0A1B42]">
                  {tr(
                    'Upload Back Card PNG, Screenshot, or Printed Card Photo',
                    'मागील बाजूचे कार्ड PNG, स्क्रीनशॉट किंवा छापील ओळखपत्राचा फोटो अपलोड करा',
                    'पिछले कार्ड का PNG, स्क्रीनशॉट या प्रिंटेड कार्ड का फोटो अपलोड करें'
                  )}
                </p>
                <p className="text-xs text-slate-500">
                  {tr(
                    'Supports downloaded BVA Back PNGs (1620 × 1020), camera photos, and cropped QR images.',
                    'डाउनलोड केलेले बविआ मागील PNG (1620 × 1020), कॅमेरा फोटो आणि क्रॉप केलेले QR सपोर्ट करते.',
                    'डाउनलोड बविआ बैक PNG (1620 × 1020), कैमरा फोटो और क्रॉप किए गए QR का समर्थन करता है।'
                  )}
                </p>
              </div>
            </div>

            <button
              type="button"
              data-testid="qr-upload-image-btn"
              onClick={() => imageInputRef.current?.click()}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-[#073997] hover:bg-[#0A1B42] text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <ImageUp className="w-4 h-4" />
              <span>{tr('Choose Card Image', 'कार्ड इमेज निवडा', 'कार्ड इमेज चुनें')}</span>
            </button>
          </div>
        </div>
      )}

      {/* Polite Scanner Status Feedback */}
      {feedback.type !== 'idle' && (
        <div
          role="status"
          aria-live="polite"
          data-testid="qr-scanner-status"
          data-scan-state={feedback.type}
          className={`rounded-lg px-3.5 py-2.5 text-xs sm:text-sm font-semibold flex items-start gap-2 ${
            feedback.type === 'detected'
              ? 'bg-emerald-50 border border-emerald-200 text-emerald-900'
              : feedback.type === 'scanning'
              ? 'bg-blue-50 border border-blue-200 text-[#073997]'
              : 'bg-rose-50 border border-rose-200 text-rose-800'
          }`}
        >
          {feedback.type === 'detected' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" />
          ) : feedback.type === 'scanning' ? (
            <Loader2 className="w-4 h-4 shrink-0 mt-0.5 animate-spin" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-700" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}
    </div>
  );
};
