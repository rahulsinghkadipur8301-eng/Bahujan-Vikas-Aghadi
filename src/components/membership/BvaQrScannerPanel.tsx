import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  CameraOff,
  CheckCircle2,
  Flashlight,
  ImageUp,
  Keyboard,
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
  onFocusManualEntry?: () => void;
}

type ScannerMode = 'camera' | 'image';
type CameraState = 'idle' | 'requesting' | 'active' | 'denied' | 'unavailable';

interface ScanFeedback {
  type: 'idle' | 'ready' | 'scanning' | 'detected' | 'error';
  title: string;
  detail: string;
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
  onCodeDetected,
  onFocusManualEntry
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
    title: '',
    detail: ''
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
        title: tr('QR Recognized', 'QR कोड ओळखला गेला', 'QR कोड पहचाना गया'),
        detail: tr(
          `Opening saved membership record ${code}…`,
          `जतन सदस्यत्व नोंद ${code} उघडत आहे…`,
          `सहेजा गया सदस्य अभिलेख ${code} खोला जा रहा है…`
        )
      });
      onCodeDetected(code);
    },
    [onCodeDetected, stopCameraStream, tr]
  );

  const reportPayloadRejection = useCallback(
    (reason: 'no-qr-found' | 'not-bva-card' | 'invalid-code' | 'decode-error') => {
      if (reason === 'not-bva-card' || reason === 'invalid-code') {
        setFeedback({
          type: 'error',
          title: tr('Unrecognized QR', 'अज्ञात QR कोड', 'अमान्य QR कोड'),
          detail: tr(
            'This QR code does not belong to an official Bahujan Vikas Aaghadi membership card.',
            'हा QR कोड बहुजन विकास आघाडीच्या अधिकृत सदस्य ओळखपत्राचा नाही.',
            'यह QR कोड आधिकारिक बहुजन विकास आघाडी सदस्य पहचान पत्र का नहीं है।'
          )
        });
        return;
      }
      setFeedback({
        type: 'error',
        title: tr('Unable to Read QR', 'QR वाचता आला नाही', 'QR पढ़ा नहीं जा सका'),
        detail: tr(
          'No clear QR code was detected. Upload or point at the Front side of the BVA membership card where the white QR square is printed.',
          'स्पष्ट QR कोड आढळला नाही. कृपया बविआ सदस्य ओळखपत्राची समोरील बाजू (जिथे पांढरा QR चौकोन आहे) स्कॅन किंवा अपलोड करा.',
          'कोई स्पष्ट QR कोड नहीं मिला। कृपया बविआ सदस्य कार्ड के सामने वाले हिस्से (जहाँ सफ़ेद QR बॉक्स है) को स्कैन या अपलोड करें।'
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
      setFeedback({ type: 'idle', title: '', detail: '' });

      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        setCameraState('unavailable');
        setFeedback({
          type: 'error',
          title: tr('Camera Access Required', 'कॅमेरा परवानगी आवश्यक', 'कैमरा अनुमति आवश्यक'),
          detail: tr(
            'Live camera access is unavailable in this browser. Choose "Scan from Photo or Screenshot" to upload the Front Card PNG.',
            'या ब्राउझरमध्ये थेट कॅमेरा उपलब्ध नाही. समोरील बाजूचे कार्ड PNG अपलोड करण्यासाठी "फोटो किंवा स्क्रीनशॉटमधून स्कॅन करा" निवडा.',
            'इस ब्राउज़र में लाइव कैमरा उपलब्ध नहीं है। सामने का कार्ड PNG अपलोड करने के लिए "फोटो या स्क्रीनशॉट से स्कैन करें" चुनें।'
          )
        });
        return;
      }

      setCameraState('requesting');

      try {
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
        setFeedback({
          type: 'ready',
          title: tr('Camera Ready', 'कॅमेरा सज्ज आहे', 'कैमरा तैयार है'),
          detail: tr(
            'Scanning Membership QR… Point at the white QR square on the front of the BVA card.',
            'सदस्यत्व QR स्कॅन होत आहे… बविआ ओळखपत्राच्या समोरील बाजूचा पांढरा QR चौकोन फ्रेममध्ये धरा.',
            'सदस्यता QR स्कैन हो रहा है… बविआ कार्ड के सामने वाले हिस्से का सफ़ेद QR बॉक्स फ्रेम में रखें।'
          )
        });

        window.requestAnimationFrame(async () => {
          const videoEl = videoRef.current;
          if (!videoEl || !streamRef.current) return;
          videoEl.srcObject = streamRef.current;
          try {
            await videoEl.play();
          } catch {
            // Handled via muted + playsInline
          }
          scanTimerRef.current = window.setInterval(() => {
            void runCameraScanTick();
          }, 180);
        });
      } catch (err) {
        const errName = err instanceof DOMException ? err.name : '';
        if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
          setCameraState('denied');
          setFeedback({
            type: 'error',
            title: tr('Camera Access Required', 'कॅमेरा परवानगी आवश्यक', 'कैमरा अनुमति आवश्यक'),
            detail: tr(
              'Camera permission was denied. Allow camera access in your browser, or use "Scan from Photo or Screenshot".',
              'कॅमेरा परवानगी नाकारली गेली. ब्राउझरमध्ये कॅमेरा परवानगी द्या किंवा "फोटो किंवा स्क्रीनशॉटमधून स्कॅन करा" वापरा.',
              'कैमरा अनुमति अस्वीकृत हुई। ब्राउज़र में कैमरा अनुमति दें या "फोटो या स्क्रीनशॉट से स्कैन करें" उपयोग करें।'
            )
          });
        } else {
          setCameraState('unavailable');
          setFeedback({
            type: 'error',
            title: tr('Camera Access Required', 'कॅमेरा परवानगी आवश्यक', 'कैमरा अनुमति आवश्यक'),
            detail: tr(
              'No live camera was detected on this device. Use "Scan from Photo or Screenshot" to scan your downloaded BVA Front Card PNG.',
              'या डिव्हाइसवर थेट कॅमेरा आढळला नाही. तुमचे डाउनलोड केलेले समोरील कार्ड PNG स्कॅन करण्यासाठी "फोटो किंवा स्क्रीनशॉटमधून स्कॅन करा" निवडा.',
              'इस डिवाइस पर लाइव कैमरा नहीं मिला। अपना डाउनलोड किया गया सामने का कार्ड PNG स्कैन करने के लिए "फोटो या स्क्रीनशॉट से स्कैन करें" चुनें।'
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
      title: tr('Scanning Membership QR…', 'सदस्यत्व QR स्कॅन होत आहे…', 'सदस्यता QR स्कैन हो रहा है…'),
      detail: tr(
        'Reading QR code locally on your device without uploading the photo.',
        'फोटो अपलोड न करता तुमच्या डिव्हाइसवरच QR कोड वाचला जात आहे.',
        'फोटो अपलोड किए बिना आपके डिवाइस पर ही QR कोड पढ़ा जा रहा है।'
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
      className="rounded-2xl border border-[#073997]/20 bg-[#FAF9F5] p-4 sm:p-6 space-y-4"
    >
      {/* Header + Mode Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#073997] text-[#F2CA52] flex items-center justify-center shrink-0 shadow-xs">
            <QrCode className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h4 className="text-base sm:text-lg font-extrabold text-[#0A1B42] font-marathi leading-snug">
              {tr(
                'Scan Your Membership Card',
                'तुमचे सदस्य ओळखपत्र स्कॅन करा',
                'अपना सदस्य पहचान पत्र स्कैन करें'
              )}
            </h4>
            <p className="text-xs sm:text-[13px] text-slate-600 leading-snug mt-0.5">
              {tr(
                'Scan the unique QR code on the front of a BVA card using your camera or an uploaded card image.',
                'बविआ ओळखपत्राच्या समोरील बाजूवरील अद्वितीय QR कोड कॅमेऱ्याने किंवा अपलोड प्रतिमेतून स्कॅन करा.',
                'बविआ कार्ड के सामने वाले हिस्से पर मौजूद अद्वितीय QR कोड को कैमरे या कार्ड छवि से स्कैन करें।'
              )}
            </p>
          </div>
        </div>

        <div
          className="inline-flex items-center p-1 rounded-xl bg-white border border-slate-200 self-start sm:self-center shrink-0"
          role="group"
          aria-label={tr('QR scan mode', 'QR स्कॅन पद्धत', 'QR स्कैन विधि')}
        >
          <button
            type="button"
            data-testid="qr-mode-camera-btn"
            aria-pressed={mode === 'camera'}
            onClick={() => {
              setMode('camera');
              setFeedback({ type: 'idle', title: '', detail: '' });
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              mode === 'camera'
                ? 'bg-[#073997] text-white'
                : 'text-[#0A1B42] hover:bg-slate-100'
            }`}
          >
            <Camera className="w-3.5 h-3.5 shrink-0" />
            <span>{tr('Camera', 'कॅमेरा', 'कैमरा')}</span>
          </button>

          <button
            type="button"
            data-testid="qr-mode-image-btn"
            aria-pressed={mode === 'image'}
            onClick={() => {
              stopCameraStream();
              setMode('image');
              setFeedback({ type: 'idle', title: '', detail: '' });
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              mode === 'image'
                ? 'bg-[#073997] text-white'
                : 'text-[#0A1B42] hover:bg-slate-100'
            }`}
          >
            <ImageUp className="w-3.5 h-3.5 shrink-0" />
            <span>{tr('Photo / Screenshot', 'फोटो / स्क्रीनशॉट', 'फोटो / स्क्रीनशॉट')}</span>
          </button>
        </div>
      </div>

      {/* MODE 1: LIVE CAMERA SCANNER */}
      {mode === 'camera' && (
        <div className="space-y-3">
          {cameraState === 'active' ? (
            <div className="space-y-3">
              <div className="relative w-full max-w-[460px] mx-auto aspect-[4/3] rounded-2xl overflow-hidden bg-[#061333] border-2 border-[#073997] shadow-lg">
                <video
                  ref={videoRef}
                  muted
                  playsInline
                  autoPlay
                  className="w-full h-full object-cover"
                />

                {/* Royal-Blue Vignette + Gold Corner Reticle */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#061333]/20"
                >
                  <div className="relative w-52 h-52 sm:w-56 sm:h-56">
                    <span className="absolute top-0 left-0 w-8 h-8 border-t-[3.5px] border-l-[3.5px] border-[#F2CA52] rounded-tl-xl" />
                    <span className="absolute top-0 right-0 w-8 h-8 border-t-[3.5px] border-r-[3.5px] border-[#F2CA52] rounded-tr-xl" />
                    <span className="absolute bottom-0 left-0 w-8 h-8 border-b-[3.5px] border-l-[3.5px] border-[#F2CA52] rounded-bl-xl" />
                    <span className="absolute bottom-0 right-0 w-8 h-8 border-b-[3.5px] border-r-[3.5px] border-[#F2CA52] rounded-br-xl" />
                    {!prefersReducedMotion && (
                      <div className="bva-qr-scanline absolute left-2.5 right-2.5 h-0.5 bg-[#F2CA52]/95 shadow-[0_0_12px_rgba(242,202,82,0.9)]" />
                    )}
                  </div>
                </div>

                <div className="absolute bottom-3 inset-x-3 text-center">
                  <span className="inline-block px-3 py-1 rounded-lg bg-[#0A1B42]/85 text-white text-[11px] font-semibold">
                    {tr(
                      'Align the white QR square on the front of the BVA card',
                      'बविआ ओळखपत्राच्या समोरील बाजूचा पांढरा QR चौकोन फ्रेममध्ये धरा',
                      'बविआ कार्ड के सामने का सफ़ेद QR बॉक्स फ्रेम के अंदर रखें'
                    )}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  data-testid="qr-stop-camera-btn"
                  onClick={stopCameraStream}
                  className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[42px] rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                >
                  <CameraOff className="w-4 h-4" />
                  <span>{tr('Stop Camera', 'कॅमेरा बंद करा', 'कैमरा बंद करें')}</span>
                </button>

                <button
                  type="button"
                  onClick={handleSwitchCamera}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[42px] rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-[#0A1B42] text-xs font-bold cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{tr('Switch Camera', 'कॅमेरा बदला', 'कैमरा बदलें')}</span>
                </button>

                {torchSupported && (
                  <button
                    type="button"
                    onClick={() => void handleToggleTorch()}
                    aria-pressed={torchOn}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[42px] rounded-xl border text-xs font-bold cursor-pointer ${
                      torchOn
                        ? 'bg-[#FFF033] border-amber-400 text-[#0A1B42]'
                        : 'bg-white border-slate-300 hover:bg-slate-50 text-[#0A1B42]'
                    }`}
                  >
                    <Flashlight className="w-3.5 h-3.5" />
                    <span>{tr('Flashlight', 'फ्लॅशलाइट', 'फ़्लैशलाइट')}</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-[#073997]/30 bg-white p-5 space-y-4">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-3 text-center sm:text-left">
                  <div className="w-11 h-11 rounded-xl bg-[#073997]/10 text-[#073997] flex items-center justify-center shrink-0">
                    <ScanLine className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-sm font-bold text-[#0A1B42]">
                      {tr(
                        'Instant Front-of-Card QR Verification',
                        'ओळखपत्राच्या समोरील QR ची तत्काळ पडताळणी',
                        'कार्ड के सामने वाले QR की तुरंत पुष्टि'
                      )}
                    </p>
                    <p className="text-xs text-slate-500">
                      {tr(
                        'Camera frames are decoded locally on your device. Video is never uploaded.',
                        'कॅमेरा फ्रेम तुमच्या डिव्हाइसवरच वाचली जाते; कोणताही व्हिडिओ अपलोड केला जात नाही.',
                        'कैमरा फ्रेम आपके डिवाइस पर ही पढ़ी जाती है; कोई वीडियो अपलोड नहीं होता।'
                      )}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2 shrink-0">
                  <button
                    type="button"
                    data-testid="qr-start-camera-btn"
                    disabled={cameraState === 'requesting'}
                    onClick={() => void startCamera(facingMode)}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[46px] rounded-xl bg-[#073997] hover:bg-[#0A1B42] disabled:opacity-60 text-white text-xs sm:text-sm font-bold font-marathi transition-colors cursor-pointer whitespace-nowrap shadow-xs"
                  >
                    {cameraState === 'requesting' ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Camera className="w-4 h-4" />
                    )}
                    <span>
                      {cameraState === 'requesting'
                        ? tr('Opening Camera…', 'कॅमेरा सुरू होत आहे…', 'कैमरा खुल रहा है…')
                        : tr(
                            'Open Camera to Scan',
                            'स्कॅन करण्यासाठी कॅमेरा सुरू करा',
                            'स्कैन करने के लिए कैमरा खोलें'
                          )}
                    </span>
                  </button>

                  <button
                    type="button"
                    data-testid="qr-switch-to-photo-btn"
                    onClick={() => setMode('image')}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 min-h-[46px] rounded-xl border border-slate-300 bg-[#FAF9F5] hover:bg-slate-100 text-[#0A1B42] text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <ImageUp className="w-4 h-4 text-[#073997]" />
                    <span>
                      {tr(
                        'Scan from Photo or Screenshot',
                        'फोटो किंवा स्क्रीनशॉटमधून स्कॅन करा',
                        'फोटो या स्क्रीनशॉट से स्कैन करें'
                      )}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* MODE 2: SCAN FROM PHOTO OR SCREENSHOT */}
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
                  alt={tr(
                    'Scanned card preview',
                    'स्कॅन केलेल्या ओळखपत्राचा नमुना',
                    'स्कैन किए गए कार्ड का पूर्वावलोकन'
                  )}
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
                    'Scan from Photo or Screenshot',
                    'फोटो किंवा स्क्रीनशॉटमधून स्कॅन करा',
                    'फोटो या स्क्रीनशॉट से स्कैन करें'
                  )}
                </p>
                <p className="text-xs text-slate-500">
                  {tr(
                    'Upload your downloaded BVA Front Card PNG (1620 × 1020), screenshot, or clear printed card photo.',
                    'तुमचे डाउनलोड केलेले समोरील बविआ कार्ड PNG (1620 × 1020), स्क्रीनशॉट किंवा स्पष्ट फोटो अपलोड करा.',
                    'अपना डाउनलोड किया गया सामने का बविआ कार्ड PNG (1620 × 1020), स्क्रीनशॉट या स्पष्ट फोटो अपलोड करें।'
                  )}
                </p>
              </div>
            </div>

            <button
              type="button"
              data-testid="qr-upload-image-btn"
              onClick={() => imageInputRef.current?.click()}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[46px] rounded-xl bg-[#073997] hover:bg-[#0A1B42] text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <ImageUp className="w-4 h-4" />
              <span>{tr('Choose Photo / PNG', 'फोटो / PNG निवडा', 'फोटो / PNG चुनें')}</span>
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
          className={`rounded-xl px-4 py-3 text-xs sm:text-sm flex items-start gap-2.5 ${
            feedback.type === 'detected'
              ? 'bg-emerald-50 border border-emerald-200 text-emerald-900'
              : feedback.type === 'scanning' || feedback.type === 'ready'
              ? 'bg-blue-50 border border-blue-200 text-[#073997]'
              : 'bg-rose-50 border border-rose-200 text-rose-800'
          }`}
        >
          {feedback.type === 'detected' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" />
          ) : feedback.type === 'scanning' ? (
            <Loader2 className="w-4 h-4 shrink-0 mt-0.5 animate-spin" />
          ) : feedback.type === 'ready' ? (
            <ScanLine className="w-4 h-4 shrink-0 mt-0.5 text-[#073997]" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-700" />
          )}
          <div className="space-y-0.5">
            <p className="font-extrabold">{feedback.title}</p>
            {feedback.detail && <p className="text-xs opacity-90">{feedback.detail}</p>}
          </div>
        </div>
      )}

      {/* Alternative Manual Entry Option */}
      {onFocusManualEntry && (
        <div className="flex items-center justify-end pt-1">
          <button
            type="button"
            data-testid="qr-enter-number-instead-btn"
            onClick={() => {
              stopCameraStream();
              onFocusManualEntry();
            }}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#073997] hover:text-[#0A1B42] underline underline-offset-4 cursor-pointer"
          >
            <Keyboard className="w-3.5 h-3.5" />
            <span>
              {tr(
                'Enter Membership Number Instead',
                'त्याऐवजी सदस्य क्रमांक प्रविष्ट करा',
                'इसके बजाय सदस्य क्रमांक दर्ज करें'
              )}
            </span>
          </button>
        </div>
      )}
    </div>
  );
};
