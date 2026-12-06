import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, MoreVertical, PlusSquare, Share, Smartphone, X } from 'lucide-react';
import { Lang } from '../../data/dossier/types';
import { usePWAInstall } from '../../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  currentLang: Lang;
  variant?: 'header' | 'drawer';
  onActionTaken?: () => void;
}

const LABELS = {
  en: {
    buttonShort: 'Install App',
    drawerTitle: 'Install BVA Official App',
    drawerSub: 'Add to your home screen for instant access & offline Membership Card',
    modalTitleIOS: 'Install BVA App on iPhone / iPad',
    modalTitleOther: 'Install BVA Official App',
    iosStep1: 'Tap the Share icon in the Safari toolbar below.',
    iosStep2: 'Scroll down and tap "Add to Home Screen".',
    iosStep3: 'Tap "Add" in the top-right corner to place the BVA icon on your home screen.',
    androidStep1: 'Open your browser menu (⋮ or address bar install icon).',
    androidStep2: 'Tap "Install app" or "Add to Home screen".',
    androidStep3: 'Confirm to launch BVA Official full-screen like a native app.',
    benefitsTitle: 'Included with the BVA App:',
    benefit1: 'Full-screen mobile experience with fast bottom navigation',
    benefit2: 'Offline access to your saved BVA Membership Card QR',
    benefit3: 'Instant updates without app store downloads',
    close: 'Got it'
  },
  mr: {
    buttonShort: 'अ‍ॅप इन्स्टॉल',
    drawerTitle: 'बविआ अधिकृत अ‍ॅप इन्स्टॉल करा',
    drawerSub: 'होम स्क्रीनवर जोडा आणि सदस्यत्व कार्ड ऑफलाइन पहा',
    modalTitleIOS: 'iPhone / iPad वर बविआ अ‍ॅप जोडा',
    modalTitleOther: 'बविआ अधिकृत अ‍ॅप इन्स्टॉल करा',
    iosStep1: 'Safari मधील खालील Share (शेअर) आयकॉनवर टॅप करा.',
    iosStep2: 'खाली स्क्रोल करा आणि "Add to Home Screen" निवडा.',
    iosStep3: 'वरच्या कोपऱ्यातील "Add" वर टॅप करा — बविआ अ‍ॅप तयार आहे.',
    androidStep1: 'ब्राउझर मेनू (⋮ किंवा अ‍ॅड्रेस बारमधील इन्स्टॉल चिन्ह) उघडा.',
    androidStep2: '"Install app" किंवा "Add to Home screen" निवडा.',
    androidStep3: 'खात्री करा आणि बविआ अ‍ॅप थेट होम स्क्रीनवरून वापरा.',
    benefitsTitle: 'बविआ अ‍ॅपचे फायदे:',
    benefit1: 'पूर्ण-स्क्रीन मोबाइल अनुभव व जलद नेव्हिगेशन',
    benefit2: 'इंटरनेट नसतानाही जतन केलेले सदस्यत्व कार्ड व QR कोड उपलब्ध',
    benefit3: 'कोणत्याही अतिरिक्त डाउनलोडशिवाय तात्काळ अपडेट्स',
    close: 'समजले'
  },
  hi: {
    buttonShort: 'ऐप इंस्टॉल',
    drawerTitle: 'बविआ आधिकारिक ऐप इंस्टॉल करें',
    drawerSub: 'होम स्क्रीन पर जोड़ें और सदस्यता कार्ड ऑफ़लाइन देखें',
    modalTitleIOS: 'iPhone / iPad पर बविआ ऐप जोड़ें',
    modalTitleOther: 'बविआ आधिकारिक ऐप इंस्टॉल करें',
    iosStep1: 'Safari के निचले टूलबार में Share आइकन पर टैप करें।',
    iosStep2: 'नीचे स्क्रॉल करें और "Add to Home Screen" चुनें।',
    iosStep3: 'ऊपर दाईं ओर "Add" पर टैप करें — बविआ ऐप तैयार है।',
    androidStep1: 'ब्राउज़र मेनू (⋮ या एड्रेस बार का इंस्टॉल आइकन) खोलें।',
    androidStep2: '"Install app" या "Add to Home screen" पर टैप करें।',
    androidStep3: 'पुष्टि करें और बविआ ऐप सीधे होम स्क्रीन से चलाएं।',
    benefitsTitle: 'बविआ ऐप की विशेषताएं:',
    benefit1: 'फुल-स्क्रीन मोबाइल अनुभव और तेज़ नेविगेशन',
    benefit2: 'बिना इंटरनेट के भी सहेजा गया सदस्यता कार्ड व QR उपलब्ध',
    benefit3: 'बिना ऐप स्टोर डाउनलोड के तुरंत अपडेट्स',
    close: 'ठीक है'
  }
} as const;

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  currentLang,
  variant = 'header',
  onActionTaken
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  useEffect(() => {
    if (!showGuide) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowGuide(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showGuide]);

  // Automatically suppress install UI when already running as an installed standalone PWA
  if (isInstalled) {
    return null;
  }

  const copy = LABELS[currentLang] || LABELS.en;

  const handleTrigger = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted && onActionTaken) {
        onActionTaken();
      }
      return;
    }
    setShowGuide(true);
  };

  const guideModal =
    showGuide && typeof document !== 'undefined'
      ? createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="bva-pwa-install-guide-title"
            data-testid="pwa-install-guide-modal"
            className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-[#0A1B42]/55 backdrop-blur-xs p-3 sm:p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowGuide(false);
            }}
          >
            <div className="w-full max-w-md rounded-t-3xl sm:rounded-2xl bg-white border border-[#DCE3EE] shadow-2xl overflow-hidden pb-safe">
              {/* Header */}
              <div className="flex items-center justify-between gap-3 px-5 py-4 bg-[#FAF9F5] border-b border-[#E2E8F0]">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src="/pwa-192x192.png"
                    alt="BVA Official App Icon"
                    className="w-11 h-11 rounded-xl border border-[#DCE3EE] shadow-2xs shrink-0"
                  />
                  <div className="min-w-0">
                    <h3
                      id="bva-pwa-install-guide-title"
                      className="text-base font-extrabold text-[#0A1B42] font-marathi leading-snug"
                    >
                      {isIOS ? copy.modalTitleIOS : copy.modalTitleOther}
                    </h3>
                    <p className="text-xs font-medium text-[#526075] truncate">
                      BVA Official · Standalone App
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  aria-label="Close install instructions"
                  className="min-h-[44px] min-w-[44px] rounded-xl bg-white border border-[#E2E8F0] text-[#0A1B42] hover:bg-[#FFF033] flex items-center justify-center cursor-pointer shrink-0 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Steps */}
              <div className="px-5 py-4 space-y-4">
                <ol className="space-y-3 text-sm text-[#1E293B] font-marathi">
                  <li className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-lg bg-[#EFF4FF] text-[#073997] font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                      {isIOS ? <Share className="w-3.5 h-3.5" /> : <MoreVertical className="w-3.5 h-3.5" />}
                    </span>
                    <span className="leading-relaxed">
                      <strong className="text-[#0A1B42]">1.</strong>{' '}
                      {isIOS ? copy.iosStep1 : copy.androidStep1}
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-lg bg-[#EFF4FF] text-[#073997] font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                      <PlusSquare className="w-3.5 h-3.5" />
                    </span>
                    <span className="leading-relaxed">
                      <strong className="text-[#0A1B42]">2.</strong>{' '}
                      {isIOS ? copy.iosStep2 : copy.androidStep2}
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-lg bg-[#FEFCE8] text-[#0A1B42] border border-[#F2CA52] font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                      <Smartphone className="w-3.5 h-3.5" />
                    </span>
                    <span className="leading-relaxed">
                      <strong className="text-[#0A1B42]">3.</strong>{' '}
                      {isIOS ? copy.iosStep3 : copy.androidStep3}
                    </span>
                  </li>
                </ol>

                <div className="rounded-xl bg-[#FAF9F5] border border-[#E2E8F0] px-4 py-3 space-y-1.5">
                  <p className="text-xs font-extrabold text-[#0A1B42] font-marathi">
                    {copy.benefitsTitle}
                  </p>
                  <ul className="text-xs text-[#475569] space-y-1 font-marathi list-disc pl-4">
                    <li>{copy.benefit1}</li>
                    <li>{copy.benefit2}</li>
                    <li>{copy.benefit3}</li>
                  </ul>
                </div>

                <button
                  type="button"
                  data-testid="pwa-install-guide-close"
                  onClick={() => setShowGuide(false)}
                  className="w-full min-h-[46px] rounded-xl bg-[#073997] hover:bg-[#0A1B42] text-white text-sm font-extrabold font-marathi transition-colors cursor-pointer"
                >
                  {copy.close}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  if (variant === 'drawer') {
    return (
      <>
        <button
          type="button"
          data-testid="pwa-install-drawer-btn"
          onClick={handleTrigger}
          className="w-full min-h-[54px] px-4 py-3 rounded-2xl text-left bg-[#FEFCE8] hover:bg-[#FFF033]/80 active:bg-[#FFF033] text-[#0A1B42] border border-[#D4A000]/45 shadow-2xs transition-colors cursor-pointer flex items-center justify-between gap-3"
        >
          <span className="inline-flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-[#073997] text-[#FFF033] flex items-center justify-center shrink-0">
              <Download className="w-5 h-5" aria-hidden="true" />
            </span>
            <span className="flex flex-col min-w-0">
              <span className="text-sm font-black tracking-tight leading-tight text-[#0A1B42] font-marathi">
                {copy.drawerTitle}
              </span>
              <span className="text-[11px] font-medium text-[#475569] leading-snug mt-0.5 font-marathi">
                {copy.drawerSub}
              </span>
            </span>
          </span>
          <Smartphone className="w-4 h-4 text-[#073997] shrink-0" aria-hidden="true" />
        </button>
        {guideModal}
      </>
    );
  }

  return (
    <>
      <button
        type="button"
        data-testid="pwa-install-header-btn"
        onClick={handleTrigger}
        aria-label={copy.drawerTitle}
        className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[38px] rounded-lg bg-[#073997] hover:bg-[#0A1B42] text-white text-[11.5px] font-extrabold tracking-tight transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-2xs"
      >
        <Download className="w-3.5 h-3.5 text-[#FFF033] shrink-0" aria-hidden="true" />
        <span className="font-marathi">{copy.buttonShort}</span>
      </button>
      {guideModal}
    </>
  );
};
