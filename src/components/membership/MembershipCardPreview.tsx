import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  CARD_LOGICAL_HEIGHT,
  CARD_LOGICAL_WIDTH,
  CardFocusField,
  CardSide,
  MembershipCardModel
} from '../../utils/membershipRules';

interface MembershipCardPreviewProps {
  model: MembershipCardModel;
  activeSide: CardSide;
  focusedField?: CardFocusField | null;
  isFormFocused?: boolean;
  prefersReducedMotion?: boolean;
  issuanceSweepKey?: number;
  compact?: boolean;
}

const EASE_CONTROLLED = 'cubic-bezier(0.22, 1, 0.36, 1)';

export const MembershipCardPreview: React.FC<MembershipCardPreviewProps> = ({
  model,
  activeSide,
  focusedField = null,
  isFormFocused = false,
  prefersReducedMotion = false,
  issuanceSweepKey = 0,
  compact = false
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(0.45);
  const [tilt, setTilt] = useState<{ rx: number; ry: number }>({ rx: 0, ry: 0 });
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [photoLoaded, setPhotoLoaded] = useState<boolean>(false);
  const [sweepActive, setSweepActive] = useState<boolean>(false);
  const [isVisible, setIsVisible] = useState<boolean>(true);
  const [localePulse, setLocalePulse] = useState<boolean>(false);
  const prevLangRef = useRef(model.cardLanguage);

  // Measure responsive stage width so the exact 1080x680 (27:17) logical artwork scales crisply
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const updateScale = () => {
      const width = el.clientWidth;
      if (width > 0) {
        setScale(width / CARD_LOGICAL_WIDTH);
      }
    };
    updateScale();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(updateScale);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', updateScale);
    return () => window.removeEventListener('resize', updateScale);
  }, []);

  // Pause decorative tilt/sweep when tab or section is hidden
  useEffect(() => {
    const onVis = () => {
      if (document.hidden) {
        setIsVisible(false);
        setTilt({ rx: 0, ry: 0 });
      } else {
        setIsVisible(true);
      }
    };
    document.addEventListener('visibilitychange', onVis);

    const el = stageRef.current;
    let io: IntersectionObserver | null = null;
    if (el && typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(
        (entries) => {
          const vis = entries.some((e) => e.isIntersecting);
          setIsVisible(vis && !document.hidden);
          if (!vis) setTilt({ rx: 0, ry: 0 });
        },
        { threshold: 0.05 }
      );
      io.observe(el);
    }

    return () => {
      document.removeEventListener('visibilitychange', onVis);
      io?.disconnect();
    };
  }, []);

  // Settle pointer tilt immediately whenever a form input is focused or reduced-motion is enabled
  useEffect(() => {
    if (isFormFocused || prefersReducedMotion || !isVisible) {
      setTilt({ rx: 0, ry: 0 });
    }
  }, [isFormFocused, prefersReducedMotion, isVisible]);

  // Generate high-contrast static QR ONLY after record is genuinely saved
  useEffect(() => {
    let cancelled = false;
    if (!model.isIssued || !model.qrUrl) {
      setQrDataUrl('');
      return;
    }
    QRCode.toDataURL(model.qrUrl, {
      errorCorrectionLevel: 'M',
      margin: 3,
      width: 768,
      color: {
        dark: '#000000',
        light: '#FFFFFF'
      }
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl('');
      });

    return () => {
      cancelled = true;
    };
  }, [model.isIssued, model.qrUrl]);

  // Soft 220ms fade when a new member photo loads
  useEffect(() => {
    if (!model.photoDataUrl) {
      setPhotoLoaded(false);
      return;
    }
    setPhotoLoaded(false);
    const id = window.requestAnimationFrame(() => setPhotoLoaded(true));
    return () => window.cancelAnimationFrame(id);
  }, [model.photoDataUrl]);

  // Short 180ms label crossfade on card language change without shifting layout
  useEffect(() => {
    if (prevLangRef.current !== model.cardLanguage) {
      prevLangRef.current = model.cardLanguage;
      if (!prefersReducedMotion) {
        setLocalePulse(true);
        const t = window.setTimeout(() => setLocalePulse(false), 180);
        return () => window.clearTimeout(t);
      }
    }
  }, [model.cardLanguage, prefersReducedMotion]);

  // Single 500ms golden light sweep along card border on genuine successful issuance
  useEffect(() => {
    if (issuanceSweepKey <= 0 || prefersReducedMotion || !isVisible) return;
    setSweepActive(true);
    const timer = window.setTimeout(() => setSweepActive(false), 560);
    return () => window.clearTimeout(timer);
  }, [issuanceSweepKey, prefersReducedMotion, isVisible]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (
      compact ||
      prefersReducedMotion ||
      isFormFocused ||
      !isVisible ||
      e.pointerType !== 'mouse'
    ) {
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Number((-ny * 7.5).toFixed(2)),
      ry: Number((nx * 8.5).toFixed(2))
    });
  };

  const handlePointerLeave = () => {
    setTilt({ rx: 0, ry: 0 });
  };

  const isDevCard = model.cardLanguage !== 'en';
  const focusRingStyle = (field: CardFocusField): React.CSSProperties => {
    const active = focusedField === field && !model.isIssued;
    return {
      outline: active ? '2px solid rgba(242, 202, 82, 0.92)' : '2px solid transparent',
      backgroundColor: active ? 'rgba(242, 202, 82, 0.12)' : 'transparent',
      borderRadius: 10,
      transition: prefersReducedMotion
        ? 'none'
        : `outline-color 180ms ${EASE_CONTROLLED}, background-color 180ms ${EASE_CONTROLLED}`
    };
  };

  const labelFadeStyle: React.CSSProperties = {
    opacity: localePulse ? 0.45 : 1,
    transition: prefersReducedMotion ? 'none' : 'opacity 180ms ease'
  };

  const cardSurfaceGradient =
    'linear-gradient(128deg, #0C43B5 0%, #0A3596 52%, #082775 100%)';

  const renderSharedHeader = (side: CardSide) => (
    <>
      {/* Subtle sweeping translucent royal-blue decorative arcs (matching template PDF) */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          top: -195,
          right: -130,
          width: 960,
          height: 410,
          borderRadius: '50%',
          background: 'rgba(255, 255, 255, 0.055)',
          transform: 'rotate(-10deg)',
          pointerEvents: 'none'
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          top: -235,
          right: -95,
          width: 820,
          height: 345,
          borderRadius: '50%',
          background: 'rgba(9, 44, 128, 0.42)',
          transform: 'rotate(-9deg)',
          pointerEvents: 'none'
        }}
      />

      {/* Top-right approved leader portrait cutout (preserving face & aspect ratio) */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          top: 18,
          right: 32,
          width: 224,
          height: 198,
          overflow: 'hidden',
          pointerEvents: 'none',
          WebkitMaskImage:
            'linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 76%, rgba(0,0,0,0) 100%)',
          maskImage:
            'linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 76%, rgba(0,0,0,0) 100%)'
        }}
      >
        <img
          src={side === 'front' ? '/hitendra_solo.png' : '/kshitij_card_cutout.png'}
          alt=""
          draggable={false}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'contain',
            objectPosition: 'center top',
            display: 'block'
          }}
        />
      </div>

      {/* Top-left yellow emblem square + official whistle mark + Party Name */}
      <div
        style={{
          position: 'absolute',
          top: 38,
          left: 44,
          display: 'flex',
          alignItems: 'center',
          gap: 20,
          maxWidth: 740
        }}
      >
        <div
          style={{
            width: 96,
            height: 96,
            borderRadius: 14,
            backgroundColor: '#FFF000',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            padding: 6
          }}
        >
          <img
            src="/bva_whistle_mark.png"
            alt="Bahujan Vikas Aaghadi Emblem"
            draggable={false}
            style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
          />
        </div>
        <div style={{ minWidth: 0, ...labelFadeStyle }}>
          <div
            style={{
              color: '#FFFFFF',
              fontFamily: isDevCard
                ? "'Mukta', 'Noto Sans Devanagari', sans-serif"
                : "'Outfit', 'Inter', sans-serif",
              fontSize: isDevCard ? 44 : 37,
              fontWeight: 800,
              lineHeight: 1.08,
              letterSpacing: 0
            }}
          >
            {model.labels.partyPrimary}
          </div>
          <div
            style={{
              color: 'rgba(255, 255, 255, 0.92)',
              fontFamily: isDevCard
                ? "'Outfit', 'Inter', sans-serif"
                : "'Mukta', 'Noto Sans Devanagari', sans-serif",
              fontSize: 24,
              fontWeight: isDevCard ? 600 : 700,
              lineHeight: 1.2,
              marginTop: 4,
              letterSpacing: 0
            }}
          >
            {model.labels.partySecondary}
          </div>
        </div>
      </div>

      {/* Gold Membership Card Heading */}
      <div
        style={{
          position: 'absolute',
          top: 154,
          left: 44,
          color: '#F2CA52',
          fontFamily: isDevCard
            ? "'Mukta', 'Noto Sans Devanagari', sans-serif"
            : "'Outfit', 'Inter', sans-serif",
          fontSize: isDevCard ? 29 : 27,
          fontWeight: 800,
          lineHeight: 1.2,
          letterSpacing: 0,
          ...labelFadeStyle
        }}
      >
        {model.labels.cardHeading}
      </div>

      {/* Subtle header hairline rule */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          top: 214,
          left: 42,
          right: 42,
          height: 1.5,
          backgroundColor: 'rgba(255, 255, 255, 0.28)'
        }}
      />

      {/* Crisp Golden Inner Frame Border */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 13,
          borderRadius: 22,
          border: '2.2px solid #DFB955',
          pointerEvents: 'none',
          zIndex: 8
        }}
      />
    </>
  );

  const renderFrontFace = () => (
    <div
      data-testid="membership-card-front"
      aria-hidden={activeSide !== 'front'}
      style={{
        position: 'absolute',
        inset: 0,
        borderRadius: 28,
        overflow: 'hidden',
        background: cardSurfaceGradient,
        backfaceVisibility: 'hidden',
        WebkitBackfaceVisibility: 'hidden',
        transform: 'rotateY(0deg)'
      }}
    >
      {renderSharedHeader('front')}

      {/* Member Portrait Frame (Left) */}
      <div
        data-testid="card-front-photo-area"
        style={{
          position: 'absolute',
          top: 244,
          left: 44,
          width: 220,
          height: 294,
          borderRadius: 18,
          backgroundColor: 'rgba(7, 26, 71, 0.55)',
          border:
            focusedField === 'photo' && !model.isIssued
              ? '3px solid #FFF033'
              : '2.2px solid #DFB955',
          padding: 13,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          boxSizing: 'border-box',
          transition: prefersReducedMotion ? 'none' : `border-color 180ms ${EASE_CONTROLLED}`
        }}
      >
        <div
          style={{
            width: '100%',
            height: model.photoDataUrl ? '100%' : 216,
            borderRadius: 12,
            backgroundColor: '#FFFFFF',
            overflow: 'hidden',
            position: 'relative'
          }}
        >
          {model.photoDataUrl ? (
            <img
              src={model.photoDataUrl}
              alt={model.fullName ? `${model.fullName} portrait` : model.labels.photoCaption}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                objectPosition: 'center top',
                display: 'block',
                opacity: photoLoaded ? 1 : 0,
                transition: prefersReducedMotion ? 'none' : 'opacity 220ms ease'
              }}
            />
          ) : null}
        </div>
        {!model.photoDataUrl && (
          <div
            style={{
              textAlign: 'center',
              color: 'rgba(255, 255, 255, 0.9)',
              fontFamily: isDevCard
                ? "'Mukta', 'Noto Sans Devanagari', sans-serif"
                : "'Outfit', 'Inter', sans-serif",
              fontSize: isDevCard ? 18 : 15,
              fontWeight: 600,
              lineHeight: 1.2,
              paddingTop: 6,
              letterSpacing: 0,
              ...labelFadeStyle
            }}
          >
            {model.labels.photoCaption}
          </div>
        )}
      </div>

      {/* Front Details Stack (Full width right side — NO FRONT QR!) */}
      <div
        style={{
          position: 'absolute',
          top: 238,
          left: 292,
          right: 44,
          bottom: 122,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between'
        }}
      >
        {/* Full Name */}
        <div
          data-testid="card-front-fullname"
          style={{ padding: '4px 8px', ...focusRingStyle('fullName') }}
        >
          <div
            style={{
              color: 'rgba(191, 219, 254, 0.9)',
              fontFamily: isDevCard
                ? "'Mukta', 'Noto Sans Devanagari', sans-serif"
                : "'Outfit', 'Inter', sans-serif",
              fontSize: isDevCard ? 20 : 18,
              fontWeight: 600,
              lineHeight: 1.2,
              letterSpacing: 0,
              ...labelFadeStyle
            }}
          >
            {model.labels.fullName}
          </div>
          <div
            style={{
              color: '#FFFFFF',
              fontFamily: "'Mukta', 'Noto Sans Devanagari', 'Inter', sans-serif",
              fontSize: 28,
              fontWeight: 700,
              lineHeight: 1.2,
              marginTop: 2,
              minHeight: 34,
              wordBreak: 'break-word',
              overflowWrap: 'anywhere',
              letterSpacing: 0
            }}
          >
            {model.fullName}
          </div>
        </div>

        {/* Member Number (server-issued only; blank in draft) */}
        <div data-testid="card-front-number" style={{ padding: '3px 8px' }}>
          <div
            style={{
              color: 'rgba(191, 219, 254, 0.9)',
              fontFamily: isDevCard
                ? "'Mukta', 'Noto Sans Devanagari', sans-serif"
                : "'Outfit', 'Inter', sans-serif",
              fontSize: isDevCard ? 20 : 18,
              fontWeight: 600,
              lineHeight: 1.2,
              letterSpacing: 0,
              ...labelFadeStyle
            }}
          >
            {model.labels.memberNumber}
          </div>
          <div
            style={{
              color: '#F2CA52',
              fontFamily: "'JetBrains Mono', ui-monospace, monospace",
              fontSize: 22,
              fontWeight: 700,
              lineHeight: 1.25,
              marginTop: 2,
              minHeight: 28,
              fontVariantNumeric: 'tabular-nums'
            }}
          >
            {model.membershipCode}
          </div>
        </div>

        {/* Locality */}
        <div
          data-testid="card-front-locality"
          style={{ padding: '4px 8px', ...focusRingStyle('locality') }}
        >
          <div
            style={{
              color: 'rgba(191, 219, 254, 0.9)',
              fontFamily: isDevCard
                ? "'Mukta', 'Noto Sans Devanagari', sans-serif"
                : "'Outfit', 'Inter', sans-serif",
              fontSize: isDevCard ? 20 : 18,
              fontWeight: 600,
              lineHeight: 1.2,
              letterSpacing: 0,
              ...labelFadeStyle
            }}
          >
            {model.labels.locality}
          </div>
          <div
            style={{
              color: '#FFFFFF',
              fontFamily: "'Mukta', 'Noto Sans Devanagari', 'Inter', sans-serif",
              fontSize: 23,
              fontWeight: 700,
              lineHeight: 1.22,
              marginTop: 2,
              minHeight: 28,
              wordBreak: 'break-word',
              letterSpacing: 0
            }}
          >
            {model.locality}
          </div>
        </div>

        {/* Issue Date (server-issued only; blank in draft) */}
        <div data-testid="card-front-issuedate" style={{ padding: '3px 8px' }}>
          <div
            style={{
              color: 'rgba(191, 219, 254, 0.9)',
              fontFamily: isDevCard
                ? "'Mukta', 'Noto Sans Devanagari', sans-serif"
                : "'Outfit', 'Inter', sans-serif",
              fontSize: isDevCard ? 20 : 18,
              fontWeight: 600,
              lineHeight: 1.2,
              letterSpacing: 0,
              ...labelFadeStyle
            }}
          >
            {model.labels.issueDate}
          </div>
          <div
            style={{
              color: '#FFFFFF',
              fontFamily: "'Mukta', 'Noto Sans Devanagari', 'Inter', sans-serif",
              fontSize: 22,
              fontWeight: 700,
              lineHeight: 1.2,
              marginTop: 2,
              minHeight: 27,
              letterSpacing: 0
            }}
          >
            {model.issueDateFormatted}
          </div>
        </div>
      </div>

      {/* Deep Navy Footer Band with Gold Tagline */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: 112,
          backgroundColor: '#071A47',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          paddingTop: 4
        }}
      >
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            top: 0,
            left: 42,
            right: 42,
            height: 1.75,
            backgroundColor: '#DFB955'
          }}
        />
        <div
          style={{
            color: '#F2CA52',
            fontFamily: "'Mukta', 'Noto Sans Devanagari', sans-serif",
            fontSize: 31,
            fontWeight: 800,
            lineHeight: 1.15,
            letterSpacing: 0
          }}
        >
          {model.labels.tagline}
        </div>
        <div
          style={{
            color: 'rgba(255, 255, 255, 0.9)',
            fontFamily: isDevCard
              ? "'Mukta', 'Noto Sans Devanagari', sans-serif"
              : "'Outfit', 'Inter', sans-serif",
            fontSize: isDevCard ? 19 : 18,
            fontWeight: 600,
            lineHeight: 1.2,
            marginTop: 4,
            letterSpacing: 0,
            ...labelFadeStyle
          }}
        >
          {model.labels.regionLine}
        </div>
      </div>
    </div>
  );

  const renderBackFace = () => (
    <div
      data-testid="membership-card-back"
      aria-hidden={activeSide !== 'back'}
      style={{
        position: 'absolute',
        inset: 0,
        borderRadius: 28,
        overflow: 'hidden',
        background: cardSurfaceGradient,
        backfaceVisibility: 'hidden',
        WebkitBackfaceVisibility: 'hidden',
        transform: 'rotateY(180deg)'
      }}
    >
      {renderSharedHeader('back')}

      {/* Reverse Details (Left: DOB & Address ONLY — no repeated member number, no terms block) */}
      <div
        style={{
          position: 'absolute',
          top: 242,
          left: 40,
          width: 676,
          bottom: 124,
          display: 'flex',
          flexDirection: 'column',
          gap: 18
        }}
      >
        {/* Date of Birth */}
        <div
          data-testid="card-back-dob"
          style={{ padding: '4px 8px', ...focusRingStyle('dateOfBirth') }}
        >
          <div
            style={{
              color: 'rgba(191, 219, 254, 0.9)',
              fontFamily: isDevCard
                ? "'Mukta', 'Noto Sans Devanagari', sans-serif"
                : "'Outfit', 'Inter', sans-serif",
              fontSize: isDevCard ? 20 : 18,
              fontWeight: 600,
              lineHeight: 1.2,
              letterSpacing: 0,
              ...labelFadeStyle
            }}
          >
            {model.labels.dateOfBirth}
          </div>
          <div
            style={{
              color: '#FFFFFF',
              fontFamily: "'Mukta', 'Noto Sans Devanagari', 'Inter', sans-serif",
              fontSize: 26,
              fontWeight: 700,
              lineHeight: 1.25,
              marginTop: 3,
              minHeight: 33,
              letterSpacing: 0
            }}
          >
            {model.dateOfBirthFormatted}
          </div>
        </div>

        {/* Address */}
        <div
          data-testid="card-back-address"
          style={{ padding: '4px 8px', flex: 1, ...focusRingStyle('address') }}
        >
          <div
            style={{
              color: 'rgba(191, 219, 254, 0.9)',
              fontFamily: isDevCard
                ? "'Mukta', 'Noto Sans Devanagari', sans-serif"
                : "'Outfit', 'Inter', sans-serif",
              fontSize: isDevCard ? 20 : 18,
              fontWeight: 600,
              lineHeight: 1.2,
              letterSpacing: 0,
              ...labelFadeStyle
            }}
          >
            {model.labels.address}
          </div>
          <div
            style={{
              color: '#FFFFFF',
              fontFamily: "'Mukta', 'Noto Sans Devanagari', 'Inter', sans-serif",
              fontSize: model.address.length > 115 ? 20 : 23,
              fontWeight: 600,
              lineHeight: 1.32,
              marginTop: 4,
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word',
              letterSpacing: 0
            }}
          >
            {model.address}
          </div>
        </div>
      </div>

      {/* ONE Clear Back-Side QR Panel with Plain Pure-White Surround */}
      <div
        data-testid="card-back-qr-panel"
        style={{
          position: 'absolute',
          top: 246,
          right: 48,
          width: 282,
          height: 282,
          borderRadius: 18,
          backgroundColor: '#FFFFFF',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 8,
          boxSizing: 'border-box'
        }}
      >
        {model.isIssued && qrDataUrl ? (
          <img
            data-testid="card-back-qr-image"
            src={qrDataUrl}
            alt="Membership verification QR code"
            draggable={false}
            style={{
              width: '100%',
              height: '100%',
              display: 'block',
              imageRendering: 'pixelated'
            }}
          />
        ) : null}
      </div>

      {/* Deep Navy Footer Band with Approved Appa Line */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: 112,
          backgroundColor: '#071A47',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}
      >
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            top: 0,
            left: 42,
            right: 42,
            height: 1.75,
            backgroundColor: '#DFB955'
          }}
        />
        <div
          data-testid="card-back-appa-line"
          style={{
            color: '#F2CA52',
            fontFamily: "'Mukta', 'Noto Sans Devanagari', sans-serif",
            fontSize: 33,
            fontWeight: 800,
            lineHeight: 1.18,
            letterSpacing: 0
          }}
        >
          {model.labels.appaLine}
        </div>
      </div>
    </div>
  );

  const flipRotateY = activeSide === 'back' ? 180 : 0;

  return (
    <div
      ref={stageRef}
      data-testid="membership-card-stage"
      data-active-side={activeSide}
      data-issued={model.isIssued ? 'true' : 'false'}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative w-full select-none"
      style={{
        aspectRatio: '27 / 17',
        perspective: prefersReducedMotion ? 'none' : '1450px'
      }}
    >
      {/* Scaled exact 1080x680 logical surface */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: CARD_LOGICAL_WIDTH,
          height: CARD_LOGICAL_HEIGHT,
          transformOrigin: 'top left',
          transform: `scale(${scale})`
        }}
      >
        {/* Subtle desktop pointer tilt wrapper (settles to 0deg on input focus / reduced motion) */}
        <div
          style={{
            width: '100%',
            height: '100%',
            transformStyle: prefersReducedMotion ? 'flat' : 'preserve-3d',
            transform: prefersReducedMotion
              ? 'none'
              : `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
            transition: prefersReducedMotion
              ? 'none'
              : `transform 260ms ${EASE_CONTROLLED}`
          }}
        >
          {/* Flip rotor */}
          <div
            style={{
              position: 'relative',
              width: '100%',
              height: '100%',
              borderRadius: 28,
              boxShadow: '0 22px 48px rgba(8, 25, 70, 0.24), 0 4px 14px rgba(8, 25, 70, 0.14)',
              transformStyle: prefersReducedMotion ? 'flat' : 'preserve-3d',
              transform: prefersReducedMotion ? 'none' : `rotateY(${flipRotateY}deg)`,
              transition: prefersReducedMotion
                ? 'none'
                : `transform 500ms ${EASE_CONTROLLED}`
            }}
          >
            {prefersReducedMotion ? (
              activeSide === 'front' ? (
                <div style={{ position: 'absolute', inset: 0 }}>{renderFrontFace()}</div>
              ) : (
                <div style={{ position: 'absolute', inset: 0 }}>
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      transform: 'none'
                    }}
                  >
                    {/* In reduced-motion mode render back face flat without rotateY(180deg) */}
                    <div
                      data-testid="membership-card-back"
                      style={{
                        position: 'absolute',
                        inset: 0,
                        borderRadius: 28,
                        overflow: 'hidden',
                        background: cardSurfaceGradient
                      }}
                    >
                      {renderSharedHeader('back')}
                      <div
                        style={{
                          position: 'absolute',
                          top: 242,
                          left: 40,
                          width: 676,
                          bottom: 124,
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 18
                        }}
                      >
                        <div data-testid="card-back-dob" style={{ padding: '4px 8px' }}>
                          <div
                            style={{
                              color: 'rgba(191, 219, 254, 0.9)',
                              fontFamily: isDevCard
                                ? "'Mukta', 'Noto Sans Devanagari', sans-serif"
                                : "'Outfit', 'Inter', sans-serif",
                              fontSize: isDevCard ? 20 : 18,
                              fontWeight: 600
                            }}
                          >
                            {model.labels.dateOfBirth}
                          </div>
                          <div
                            style={{
                              color: '#FFFFFF',
                              fontFamily: "'Mukta', 'Noto Sans Devanagari', 'Inter', sans-serif",
                              fontSize: 26,
                              fontWeight: 700,
                              marginTop: 3,
                              minHeight: 33
                            }}
                          >
                            {model.dateOfBirthFormatted}
                          </div>
                        </div>
                        <div data-testid="card-back-address" style={{ padding: '4px 8px', flex: 1 }}>
                          <div
                            style={{
                              color: 'rgba(191, 219, 254, 0.9)',
                              fontFamily: isDevCard
                                ? "'Mukta', 'Noto Sans Devanagari', sans-serif"
                                : "'Outfit', 'Inter', sans-serif",
                              fontSize: isDevCard ? 20 : 18,
                              fontWeight: 600
                            }}
                          >
                            {model.labels.address}
                          </div>
                          <div
                            style={{
                              color: '#FFFFFF',
                              fontFamily: "'Mukta', 'Noto Sans Devanagari', 'Inter', sans-serif",
                              fontSize: model.address.length > 115 ? 20 : 23,
                              fontWeight: 600,
                              lineHeight: 1.32,
                              marginTop: 4,
                              whiteSpace: 'pre-wrap',
                              wordBreak: 'break-word'
                            }}
                          >
                            {model.address}
                          </div>
                        </div>
                      </div>
                      <div
                        data-testid="card-back-qr-panel"
                        style={{
                          position: 'absolute',
                          top: 246,
                          right: 48,
                          width: 282,
                          height: 282,
                          borderRadius: 18,
                          backgroundColor: '#FFFFFF',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          padding: 8,
                          boxSizing: 'border-box'
                        }}
                      >
                        {model.isIssued && qrDataUrl ? (
                          <img
                            data-testid="card-back-qr-image"
                            src={qrDataUrl}
                            alt="Membership verification QR code"
                            draggable={false}
                            style={{
                              width: '100%',
                              height: '100%',
                              display: 'block',
                              imageRendering: 'pixelated'
                            }}
                          />
                        ) : null}
                      </div>
                      <div
                        style={{
                          position: 'absolute',
                          left: 0,
                          right: 0,
                          bottom: 0,
                          height: 112,
                          backgroundColor: '#071A47',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                      >
                        <div
                          aria-hidden="true"
                          style={{
                            position: 'absolute',
                            top: 0,
                            left: 42,
                            right: 42,
                            height: 1.75,
                            backgroundColor: '#DFB955'
                          }}
                        />
                        <div
                          data-testid="card-back-appa-line"
                          style={{
                            color: '#F2CA52',
                            fontFamily: "'Mukta', 'Noto Sans Devanagari', sans-serif",
                            fontSize: 33,
                            fontWeight: 800
                          }}
                        >
                          {model.labels.appaLine}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )
            ) : (
              <>
                {renderFrontFace()}
                {renderBackFace()}
              </>
            )}

            {/* One restrained 500ms light sweep along border upon genuine successful issuance */}
            {sweepActive && !prefersReducedMotion && (
              <div
                aria-hidden="true"
                className="bva-membership-issuance-sweep"
                style={{
                  position: 'absolute',
                  inset: 0,
                  borderRadius: 28,
                  overflow: 'hidden',
                  pointerEvents: 'none',
                  zIndex: 12
                }}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
