import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, ChevronDown, Globe, Lock, Menu, ScanLine, X } from 'lucide-react';
import { BvaEmblem } from './BvaEmblem';
import { PWAInstallButton } from './pwa/PWAInstallButton';
import { Lang, LocalizedText, RouteId, t } from '../data/dossier/types';
import { PRIMARY_NAV_MENU } from '../data/dossier/newsMediaLocalities';

interface NavbarProps {
  currentLang: Lang;
  onSelectLang: (lang: Lang) => void;
  activeRoute: RouteId;
  activeHomeSection?: RouteId;
  onNavigate: (route: RouteId, subTab?: string, originSectionId?: string) => void;
  onJumpHomeSection?: (route: RouteId) => void;
}

interface MobileOverlayLink {
  id: string;
  label: LocalizedText;
  route: RouteId;
  subTab?: string;
  isHomeJump?: boolean;
  homeAnchor?: string;
}

const MOBILE_OVERLAY_PRIMARY: MobileOverlayLink[] = [
  { id: 'home', label: { mr: 'मुख्यपृष्ठ', en: 'Home', hi: 'मुख्य पृष्ठ' }, route: 'home', isHomeJump: true },
  { id: 'about', label: { mr: 'बविआ विषयी', en: 'About BVA', hi: 'बविआ परिचय' }, route: 'about', isHomeJump: true },
  {
    id: 'history',
    label: { mr: 'ऐतिहासिक प्रवास (१९९०–२०२६)', en: 'Party History (1990–2026)', hi: 'ऐतिहासिक यात्रा (1990–2026)' },
    route: 'about',
    subTab: 'timeline',
    homeAnchor: 'home-history'
  },
  { id: 'leadership', label: { mr: 'प्रमुख नेतृत्व', en: 'Leadership', hi: 'प्रमुख नेतृत्व' }, route: 'leadership', isHomeJump: true },
  { id: 'work', label: { mr: 'शिक्षण व कला-क्रीडा', en: 'Our Work · Education & Sports', hi: 'हमारा कार्य · शिक्षा एवं क्रीडा' }, route: 'work', isHomeJump: true },
  { id: 'development', label: { mr: 'वसई–विरार विकास', en: 'Development & Infrastructure', hi: 'विकास एवं अवसंरचना' }, route: 'development', isHomeJump: true },
  { id: 'vision', label: { mr: 'भविष्यवेधी दृष्टिकोन', en: 'Vision & Priorities', hi: 'विज़न एवं प्राथमिकताएं' }, route: 'vision' },
  { id: 'elections', label: { mr: 'निवडणुका व जनादेश', en: 'Elections & Mandate', hi: 'चुनाव एवं जनादेश' }, route: 'elections', isHomeJump: true },
  {
    id: 'bva-membership',
    label: { mr: 'सदस्य व्हा · बविआ ओळखपत्र', en: 'Become a BVA Member · Card', hi: 'सदस्य बनें · बविआ कार्ड' },
    route: 'home',
    homeAnchor: 'bva-membership'
  },
  { id: 'explore', label: { mr: 'वसई–विरार पर्यटन नकाशा', en: 'Discover Vasai–Virar Map', hi: 'वसई–विरार पर्यटन नक्शा' }, route: 'explore', isHomeJump: true }
];

const MOBILE_OVERLAY_SECONDARY: MobileOverlayLink[] = [
  { id: 'offices', label: { mr: 'जनसंपर्क कार्यालये (१७+)', en: 'Jansampark Offices', hi: 'जनसंपर्क कार्यालय' }, route: 'jansampark-karyalay' },
  { id: 'news', label: { mr: 'बातम्या व वृत्तसंकेत', en: 'News & Reports', hi: 'समाचार एवं रिपोर्ट' }, route: 'news' },
  { id: 'media', label: { mr: 'व्हिडिओ व माध्यम', en: 'Videos & Media', hi: 'वीडियो एवं मीडिया' }, route: 'media' },
  { id: 'publications', label: { mr: 'अधिकृत कागदपत्रे', en: 'Publications', hi: 'आधिकारिक दस्तावेज़' }, route: 'publications' },
  { id: 'contact', label: { mr: 'संपर्क व अधिकृत पोर्टल', en: 'Contact & Portals', hi: 'संपर्क एवं पोर्टल' }, route: 'contact' }
];

const LANG_OPTIONS: ReadonlyArray<{ code: Lang; short: string; full: string }> = [
  { code: 'mr', short: 'मराठी', full: 'मराठी' },
  { code: 'en', short: 'ENG', full: 'English' },
  { code: 'hi', short: 'हिंदी', full: 'हिंदी' }
];

export const Navbar: React.FC<NavbarProps> = ({
  currentLang,
  onSelectLang,
  activeRoute,
  activeHomeSection = 'home',
  onNavigate,
  onJumpHomeSection
}) => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<RouteId | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 18);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenDropdown(null);
        setMobileMenuOpen(false);
      }
    };
    const onClickOutside = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onClickOutside);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onClickOutside);
    };
  }, []);

  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileMenuOpen]);

  const handleLinkClick = (route: RouteId, subTab?: string) => {
    setOpenDropdown(null);
    setMobileMenuOpen(false);
    onNavigate(route, subTab);
  };

  const handleTopSectionClick = (route: RouteId) => {
    setOpenDropdown(null);
    setMobileMenuOpen(false);
    if (onJumpHomeSection) {
      onJumpHomeSection(route);
    } else {
      onNavigate(route);
    }
  };

  const handleMobileItemSelect = (item: MobileOverlayLink) => {
    setMobileMenuOpen(false);
    if (item.homeAnchor && activeRoute === 'home') {
      const target = document.getElementById(item.homeAnchor);
      if (target) {
        const offset = window.innerWidth < 640 ? 68 : 80;
        window.scrollTo({
          top: Math.max(0, target.getBoundingClientRect().top + window.scrollY - offset),
          behavior: 'smooth'
        });
        return;
      }
    }
    if (item.isHomeJump && onJumpHomeSection) {
      onJumpHomeSection(item.route);
    } else {
      onNavigate(item.route, item.subTab);
    }
  };

  const cycleLanguage = () => {
    const idx = LANG_OPTIONS.findIndex((o) => o.code === currentLang);
    const next = LANG_OPTIONS[(idx + 1) % LANG_OPTIONS.length];
    onSelectLang(next.code);
  };

  const effectiveActiveRoute: RouteId = activeRoute === 'home' ? activeHomeSection : activeRoute;

  const isParentActive = (item: (typeof PRIMARY_NAV_MENU)[number]) => {
    if (activeRoute === 'home') {
      return activeHomeSection === item.id;
    }
    if (activeRoute === 'jansampark-karyalay') {
      return item.id === 'leadership';
    }
    if (activeRoute === item.id) return true;
    if (item.children?.some((c) => c.route === activeRoute)) return true;
    return false;
  };

  const currentLangShort = LANG_OPTIONS.find((o) => o.code === currentLang)?.short || 'ENG';

  return (
    <>
      <header
        ref={navRef}
        data-testid="bva-navbar"
        data-active-section={effectiveActiveRoute}
        className={`sticky top-0 z-40 w-full bg-white pt-safe transition-shadow duration-200 ${
          isScrolled
            ? 'shadow-[0_6px_24px_rgba(10,27,66,0.09)] border-b border-[#DCE3EE]'
            : 'border-b border-[#E2E8F0]'
        }`}
      >
        {/* Single-Row Responsive Navigation Bar — Zero Crowding Even at 320px */}
        <div
          className={`bva-container-wide max-sm:px-3 flex items-center justify-between gap-2 sm:gap-4 transition-all duration-200 ${
            isScrolled ? 'py-1.5 sm:py-2.5' : 'py-2 sm:py-3'
          }`}
        >
          {/* LEFT: Crisp BVA Emblem + Marathi & English Identity */}
          <button
            type="button"
            onClick={() => handleTopSectionClick('home')}
            className="flex items-center gap-2 sm:gap-3 text-left group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#073997] rounded-lg cursor-pointer min-w-0 min-h-[44px]"
            aria-label="Bahujan Vikas Aaghadi Home"
          >
            <div className="shrink-0 hidden sm:block transition-transform group-hover:scale-105">
              <BvaEmblem variant="navbar" size={isScrolled ? 44 : 50} priority={true} />
            </div>
            <div className="shrink-0 sm:hidden">
              <BvaEmblem variant="navbar" size={34} priority={true} />
            </div>
            <div className="flex flex-col justify-center min-w-0">
              <span className="font-black text-[#0A1B42] text-[12.5px] min-[360px]:text-[14.5px] min-[390px]:text-[15.5px] sm:text-xl lg:text-[21px] tracking-tight leading-tight font-marathi group-hover:text-[#073997] transition-colors whitespace-nowrap">
                बहुजन विकास आघाडी
              </span>
              <span className="text-[8px] min-[360px]:text-[9px] min-[390px]:text-[9.5px] sm:text-xs lg:text-[12.5px] font-black text-[#073997] tracking-[0.03em] min-[360px]:tracking-[0.06em] sm:tracking-widest font-display uppercase leading-tight whitespace-nowrap mt-0.5">
                BAHUJAN VIKAS AAGHADI
              </span>
              <span className="hidden min-[480px]:block text-[8.5px] sm:text-[9.5px] xl:text-[9.5px] 2xl:text-[10.5px] text-[#334155] font-bold tracking-[0.03em] 2xl:tracking-wider uppercase leading-tight whitespace-nowrap mt-0.5">
                VASAI · VIRAR · NALASOPARA · PALGHAR
              </span>
            </div>
          </button>

          {/* CENTER: Desktop Navigation (>= xl) */}
          <nav
            className="hidden xl:flex items-center justify-center gap-1 2xl:gap-2"
            aria-label="Main Navigation"
          >
            {PRIMARY_NAV_MENU.map((item, idx) => {
              const active = isParentActive(item);
              const hasChildren = Boolean(item.children && item.children.length > 0);
              const isOpen = openDropdown === item.id;
              const alignRight = idx >= PRIMARY_NAV_MENU.length - 2;

              return (
                <div
                  key={item.id}
                  className="relative"
                  onMouseEnter={() => hasChildren && setOpenDropdown(item.id)}
                  onMouseLeave={() => hasChildren && setOpenDropdown(null)}
                >
                  <button
                    type="button"
                    data-nav-id={item.id}
                    data-active={active ? 'true' : 'false'}
                    onClick={() => handleTopSectionClick(item.id)}
                    aria-expanded={hasChildren ? isOpen : undefined}
                    aria-current={active ? 'page' : undefined}
                    className={`px-2 2xl:px-2.5 py-2 text-[12px] 2xl:text-[13px] font-extrabold uppercase tracking-wide inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0 relative ${
                      active ? 'text-[#073997]' : 'text-slate-700 hover:text-[#073997]'
                    }`}
                  >
                    <span>{t(item.label, currentLang)}</span>
                    {hasChildren && (
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                      />
                    )}
                    {active && (
                      <motion.span
                        layoutId="navbar-active-yellow-bar"
                        transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                        className="absolute bottom-0 left-2 right-2 h-[3px] bg-[#FFF033] ring-1 ring-[#0A1B42]/25 rounded-full"
                      />
                    )}
                  </button>

                  {hasChildren && isOpen && (
                    <div className={`absolute ${alignRight ? 'right-0' : 'left-0'} top-full pt-1.5 z-50`}>
                      <div className="w-64 rounded-xl bg-white border border-slate-200 shadow-2xl p-2 space-y-0.5">
                        {item.children!.map((sub, subIdx) => (
                          <button
                            key={`${sub.route}-${sub.subTab || subIdx}`}
                            type="button"
                            onClick={() => handleLinkClick(sub.route, sub.subTab)}
                            className="w-full text-left px-3 py-2.5 rounded-lg text-xs font-bold text-[#0A1B42] hover:bg-[#FAF9F5] hover:text-[#073997] transition-colors cursor-pointer"
                          >
                            {t(sub.label, currentLang)}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </nav>

          {/* RIGHT: Compact Mobile Language Toggle (< sm) / Full 3-Lang Switcher (sm+) + Accessible Menu Button */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Compact 1-tap language toggle on narrow phones (< 640px) so 320px header never crowds */}
            <button
              type="button"
              onClick={cycleLanguage}
              aria-label="Switch language"
              data-testid="mobile-header-lang-toggle"
              className="sm:hidden inline-flex items-center justify-center gap-1 px-2 min-[360px]:px-2.5 min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 bg-[#FAF9F5] active:bg-[#FFF033] text-[10.5px] min-[360px]:text-[11px] font-extrabold text-[#0A1B42] cursor-pointer shrink-0"
            >
              <Globe className="hidden min-[360px]:block w-3.5 h-3.5 text-[#073997] shrink-0" />
              <span>{currentLangShort}</span>
            </button>

            {/* Full 3-Language Segmented Switcher on sm+ */}
            <div
              className="hidden sm:flex items-center p-0.5 rounded-lg border border-slate-200 bg-[#FAF9F5]"
              role="group"
              aria-label="Language Switcher"
            >
              {LANG_OPTIONS.map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => onSelectLang(opt.code)}
                  aria-pressed={currentLang === opt.code}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap shrink-0 min-h-[36px] ${
                    currentLang === opt.code
                      ? 'bg-[#FFF033] text-[#0A1B42] ring-1 ring-[#0A1B42]/25 shadow-2xs'
                      : 'text-slate-700 hover:text-[#073997]'
                  }`}
                >
                  {opt.short}
                </button>
              ))}
            </div>

            <PWAInstallButton currentLang={currentLang} variant="header" />

            <button
              type="button"
              data-testid="mobile-menu-trigger"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="p-2 rounded-xl border border-slate-200 bg-[#FAF9F5] active:bg-[#FFF033]/60 text-[#0A1B42] hover:border-[#073997] cursor-pointer min-h-[44px] min-w-[44px] flex items-center justify-center shrink-0"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              aria-controls="bva-mobile-nav-overlay"
            >
              {mobileMenuOpen ? <X className="w-5 h-5 text-[#073997]" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* ACCESSIBLE HAMBURGER NAVIGATION DRAWER (Full-screen on Mobile, Sleek Right Drawer on Desktop) */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <>
            <motion.div
              aria-hidden="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setMobileMenuOpen(false)}
              className="hidden xl:block fixed inset-0 z-40 bg-[#0A1B42]/30 backdrop-blur-[2px]"
            />
            <motion.div
              id="bva-mobile-nav-overlay"
              data-testid="mobile-nav-overlay"
              role="dialog"
              aria-modal="true"
              aria-label="Bahujan Vikas Aaghadi Navigation Menu"
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="fixed inset-0 xl:inset-y-0 xl:right-0 xl:left-auto xl:w-[400px] xl:border-l xl:border-slate-200 xl:shadow-2xl z-50 bg-white flex flex-col pt-safe pb-safe"
            >
            {/* Overlay Top Bar with Emblem + Dedicated Close Button */}
            <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-[#E2E8F0] bg-[#FAF9F5] shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <BvaEmblem variant="navbar" size={36} priority={true} />
                <div className="min-w-0">
                  <p className="font-black text-[#0A1B42] text-sm font-marathi leading-tight truncate">
                    बहुजन विकास आघाडी
                  </p>
                  <p className="text-[10px] font-black text-[#073997] uppercase tracking-wider font-display truncate">
                    BAHUJAN VIKAS AAGHADI
                  </p>
                </div>
              </div>

              <button
                type="button"
                data-testid="mobile-menu-close"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="min-h-[44px] min-w-[44px] rounded-xl bg-white border border-[#0A1B42]/20 text-[#0A1B42] active:bg-[#FFF033] flex items-center justify-center cursor-pointer shrink-0 shadow-2xs"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Overlay Content */}
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
              {/* Prominent Trilingual Language Switcher Inside Overlay */}
              <div className="space-y-1.5">
                <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#526075] font-display">
                  {currentLang === 'mr'
                    ? 'भाषा निवडा · LANGUAGE'
                    : currentLang === 'hi'
                    ? 'भाषा चुनें · LANGUAGE'
                    : 'LANGUAGE · भाषा'}
                </p>
                <div
                  className="grid grid-cols-3 gap-2 p-1 rounded-2xl bg-[#FAF9F5] border border-[#E2E8F0]"
                  role="group"
                  aria-label="Mobile Menu Language Switcher"
                >
                  {LANG_OPTIONS.map((opt) => {
                    const selected = currentLang === opt.code;
                    return (
                      <button
                        key={opt.code}
                        type="button"
                        data-testid={`mobile-overlay-lang-${opt.code}`}
                        onClick={() => onSelectLang(opt.code)}
                        aria-pressed={selected}
                        className={`min-h-[46px] rounded-xl text-xs font-extrabold transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[#FFF033] text-[#0A1B42] ring-1 ring-[#0A1B42]/30 shadow-2xs'
                            : 'bg-white text-[#334155] border border-[#E2E8F0] active:bg-[#FAF9F5]'
                        }`}
                      >
                        {opt.full}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* In-App Install CTA (auto-hidden when already installed in standalone mode) */}
              <PWAInstallButton
                currentLang={currentLang}
                variant="drawer"
                onActionTaken={() => setMobileMenuOpen(false)}
              />

              {/* Primary Navigation Sections (Large Touch-Friendly >= 48px Targets) */}
              <nav aria-label="Primary Mobile Sections" className="space-y-1.5">
                <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#526075] font-display pb-0.5">
                  {currentLang === 'mr'
                    ? 'मुख्य विभाग'
                    : currentLang === 'hi'
                    ? 'मुख्य अनुभाग'
                    : 'MAIN SECTIONS'}
                </p>
                {MOBILE_OVERLAY_PRIMARY.map((item) => {
                  const isActive =
                    item.id !== 'history' && effectiveActiveRoute === item.route;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-testid={`mobile-nav-link-${item.id}`}
                      onClick={() => handleMobileItemSelect(item)}
                      aria-current={isActive ? 'page' : undefined}
                      className={`w-full min-h-[50px] px-4 py-3 rounded-2xl flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#FFF033] text-[#0A1B42] ring-1 ring-[#0A1B42]/25 font-black'
                          : 'bg-[#FAF9F5] hover:bg-[#F3F0E6] active:bg-[#FFF033]/50 text-[#0A1B42] border border-[#E2E8F0]/80 font-extrabold'
                      }`}
                    >
                      <span className="text-sm font-marathi leading-snug">
                        {t(item.label, currentLang)}
                      </span>
                      <ArrowRight
                        className={`w-4 h-4 shrink-0 ${
                          isActive ? 'text-[#0A1B42]' : 'text-[#073997]'
                        }`}
                      />
                    </button>
                  );
                })}
              </nav>

              {/* Secondary Pages: Offices, News, Media, Publications, Contact */}
              <div className="space-y-2 pt-2 border-t border-[#E2E8F0]">
                <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#526075] font-display">
                  {currentLang === 'mr'
                    ? 'माध्यम, दस्तऐवज व संपर्क'
                    : currentLang === 'hi'
                    ? 'मीडिया, दस्तावेज़ एवं संपर्क'
                    : 'OFFICES, MEDIA & RECORDS'}
                </p>
                <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2 pb-4">
                  {MOBILE_OVERLAY_SECONDARY.map((item) => {
                    const isActive = activeRoute === item.route;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        data-testid={`mobile-nav-link-${item.id}`}
                        onClick={() => handleMobileItemSelect(item)}
                        className={`min-h-[48px] px-3.5 py-2.5 rounded-xl text-left text-xs font-extrabold font-marathi transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                          isActive
                            ? 'bg-[#0A1B42] text-[#FFF033]'
                            : 'bg-white border border-[#E2E8F0] text-[#0A1B42] active:bg-[#FAF9F5]'
                        }`}
                      >
                        <span className="leading-snug">{t(item.label, currentLang)}</span>
                        <ArrowRight className="w-3.5 h-3.5 shrink-0 opacity-75" />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Event QR Scanner (directly above Restricted Access) & Restricted Access */}
              <div className="pt-3 pb-4 border-t border-slate-200/80 space-y-2.5">
                <button
                  type="button"
                  data-testid="nav-event-qr-scanner-link"
                  onClick={() => handleLinkClick('event', 'login')}
                  className="w-full min-h-[50px] px-4 py-3 rounded-xl text-left bg-[#073997] hover:bg-[#0A1B42] active:bg-[#081533] text-white border border-[#F2CA52]/75 shadow-sm transition-colors cursor-pointer flex items-center justify-between gap-3"
                >
                  <span className="inline-flex items-center gap-3 min-w-0">
                    <span className="w-9 h-9 rounded-lg bg-[#FFF033] text-[#0A1B42] flex items-center justify-center shrink-0 shadow-2xs">
                      <ScanLine className="w-5 h-5" aria-hidden="true" />
                    </span>
                    <span className="flex flex-col min-w-0">
                      <span className="text-sm font-extrabold tracking-tight leading-tight text-white">
                        Event QR Scanner
                      </span>
                      <span className="text-[11px] font-medium text-[#F2CA52] leading-tight truncate">
                        {currentLang === 'mr'
                          ? 'कार्यक्रम उपस्थिती पोर्टल'
                          : currentLang === 'hi'
                          ? 'कार्यक्रम उपस्थिति पोर्टल'
                          : 'Event Attendance Portal'}
                      </span>
                    </span>
                  </span>
                  <ArrowRight className="w-4 h-4 text-[#FFF033] shrink-0" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  data-testid="nav-restricted-access-link"
                  onClick={() => handleLinkClick('ops')}
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg text-left text-xs font-semibold text-slate-600 hover:text-[#10285D] hover:bg-slate-50 border border-slate-200/70 transition-colors cursor-pointer flex items-center justify-between gap-2"
                >
                  <span className="inline-flex items-center gap-2 font-marathi">
                    <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" aria-hidden="true" />
                    <span>
                      {currentLang === 'mr' ? 'अधिकृत प्रवेश' : 'Restricted Access'}
                    </span>
                  </span>
                  <span className="text-[10px] font-mono text-slate-400">
                    {currentLang === 'mr' ? 'Staff' : 'Operations'}
                  </span>
                </button>
              </div>
            </div>
          </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
};
