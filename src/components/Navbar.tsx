import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ChevronDown, Menu, X } from 'lucide-react';
import { BvaEmblem } from './BvaEmblem';
import { Lang, RouteId, t } from '../data/dossier/types';
import { PRIMARY_NAV_MENU } from '../data/dossier/newsMediaLocalities';

interface NavbarProps {
  currentLang: Lang;
  onSelectLang: (lang: Lang) => void;
  activeRoute: RouteId;
  activeHomeSection?: RouteId;
  onNavigate: (route: RouteId, subTab?: string, originSectionId?: string) => void;
  onJumpHomeSection?: (route: RouteId) => void;
}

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
  const [mobileExpanded, setMobileExpanded] = useState<RouteId | null>(null);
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
    document.body.style.overflow = mobileMenuOpen ? 'hidden' : '';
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

  return (
    <header
      ref={navRef}
      data-testid="bva-navbar"
      data-active-section={effectiveActiveRoute}
      className={`sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md pt-safe transition-shadow duration-300 ${
        isScrolled
          ? 'shadow-[0_6px_26px_rgba(10,27,66,0.08)] border-b border-[#E2E8F0]'
          : 'border-b border-[#E2E8F0]'
      }`}
    >
      {/* Crisp Light Ivory Top Institutional Strip (Zero Blue Background!) */}
      <div className="bg-[#FAF9F5] text-[#0A1B42] text-[11px] font-medium py-1.5 border-b border-[#E6E9F2]">
        <div className="bva-container max-sm:px-3 flex items-center justify-between gap-2">
          <p className="font-sans font-semibold tracking-wide truncate text-[#0A1B42]/85">
            {currentLang === 'mr'
              ? 'वसई · विरार · नालासोपारा · पालघर — प्रमाणित प्रादेशिक अभिलेखागार'
              : currentLang === 'hi'
              ? 'वसई · विरार · नालासोपारा · पालघर — प्रमाणित क्षेत्रीय अभिलेखागार'
              : 'Vasai · Virar · Nalasopara · Palghar — Verified Regional Portal'}
          </p>

          {/* Compact iOS/Android mobile language selector in top bar */}
          <div
            className="flex sm:hidden items-center gap-1 shrink-0"
            role="group"
            aria-label="Mobile Language Switcher"
          >
            {(
              [
                { code: 'mr', label: 'मराठी' },
                { code: 'en', label: 'ENG' },
                { code: 'hi', label: 'हिंदी' }
              ] as const
            ).map((opt) => (
              <button
                key={opt.code}
                type="button"
                onClick={() => onSelectLang(opt.code)}
                aria-pressed={currentLang === opt.code}
                className={`px-2 py-1 rounded-md text-[10px] font-extrabold cursor-pointer whitespace-nowrap transition-colors ${
                  currentLang === opt.code
                    ? 'bg-[#FFF033] text-[#0A1B42] ring-1 ring-[#0A1B42]/30'
                    : 'bg-white text-[#526075] border border-[#E2E8F0]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <span className="hidden md:inline-block font-mono text-[10px] font-bold text-[#073997] uppercase tracking-widest shrink-0">
            {currentLang === 'mr'
              ? 'स्वतंत्र संकल्पना सादरीकरण'
              : currentLang === 'hi'
              ? 'स्वतंत्र अवधारणा प्रस्तुति'
              : 'Independent Concept Presentation'}
          </span>
        </div>
      </div>

      {/* Main Navigation Row */}
      <div
        className={`bva-container-wide max-sm:px-3 flex items-center justify-between gap-2 sm:gap-4 transition-all duration-200 ${
          isScrolled ? 'py-2 sm:py-2.5' : 'py-2.5 sm:py-3.5'
        }`}
      >
        {/* LEFT: Preserved Logo + Exact 3-Line Format */}
        <button
          type="button"
          onClick={() => handleTopSectionClick('home')}
          className="flex items-center gap-2.5 sm:gap-3 text-left group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#073997] cursor-pointer shrink-0 min-w-0 min-h-[44px]"
          aria-label="Bahujan Vikas Aaghadi Home"
        >
          <div className="shrink-0 hidden sm:block transition-transform group-hover:scale-105">
            <BvaEmblem variant="navbar" size={isScrolled ? 48 : 54} priority={true} />
          </div>
          <div className="shrink-0 sm:hidden">
            <BvaEmblem variant="navbar" size={40} priority={true} />
          </div>
          <div className="flex flex-col justify-center">
            <span className="font-black text-[#0A1B42] text-[16px] sm:text-xl lg:text-[21px] tracking-tight leading-tight font-marathi group-hover:text-[#073997] transition-colors whitespace-nowrap">
              बहुजन विकास आघाडी
            </span>
            <span className="text-[10px] sm:text-xs lg:text-[12.5px] font-black text-[#073997] tracking-[0.09em] sm:tracking-widest font-display uppercase leading-tight whitespace-nowrap mt-0.5">
              BAHUJAN VIKAS AAGHADI
            </span>
            <span className="text-[8.5px] sm:text-[10px] lg:text-[10.5px] text-[#5F6D83] font-bold tracking-[0.04em] sm:tracking-wider uppercase leading-tight whitespace-nowrap mt-0.5">
              VASAI · VIRAR · NALASOPARA · PALGHAR
            </span>
          </div>
        </button>

        {/* CENTER: Desktop Navigation — Direct Section Jump + Smooth Scroll-Spy Moving Yellow Underline */}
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

        {/* RIGHT: Desktop/Tablet Trilingual Selector (मराठी | ENG | हिंदी) + Mobile Menu Trigger */}
        <div className="flex items-center gap-2 shrink-0">
          <div
            className="hidden sm:flex items-center p-0.5 rounded-lg border border-slate-200 bg-[#FAF9F5]"
            role="group"
            aria-label="Language Switcher"
          >
            {(
              [
                { code: 'mr', label: 'मराठी' },
                { code: 'en', label: 'ENG' },
                { code: 'hi', label: 'हिंदी' }
              ] as const
            ).map((opt) => (
              <button
                key={opt.code}
                type="button"
                onClick={() => onSelectLang(opt.code)}
                aria-pressed={currentLang === opt.code}
                className={`px-2.5 py-1.5 rounded-md text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap shrink-0 min-h-[34px] ${
                  currentLang === opt.code
                    ? 'bg-[#FFF033] text-[#0A1B42] ring-1 ring-[#0A1B42]/25 shadow-2xs'
                    : 'text-slate-700 hover:text-[#073997]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="xl:hidden p-2 rounded-xl border border-slate-200 bg-[#FAF9F5] text-[#0A1B42] hover:border-[#073997] cursor-pointer min-h-[44px] min-w-[44px] flex items-center justify-center shrink-0"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-5 h-5 text-[#073997]" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* iOS & Android Safe-Area Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="xl:hidden fixed inset-x-0 top-[94px] sm:top-[112px] bottom-0 bg-white z-50 border-t border-slate-200 overflow-y-auto px-4 py-5 pb-28">
          <div className="max-w-lg mx-auto space-y-2">
            {PRIMARY_NAV_MENU.map((item) => {
              const hasChildren = Boolean(item.children && item.children.length > 0);
              const expanded = mobileExpanded === item.id;
              const active = isParentActive(item);

              return (
                <div key={item.id} className="border-b border-slate-100 pb-2">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleTopSectionClick(item.id)}
                      className={`flex-1 text-left px-3.5 py-3 min-h-[46px] rounded-xl text-sm font-extrabold transition-colors ${
                        active
                          ? 'bg-[#FFF033] text-[#0A1B42] ring-1 ring-[#0A1B42]/25'
                          : 'text-[#0A1B42] hover:bg-[#FAF9F5]'
                      }`}
                    >
                      {t(item.label, currentLang)}
                    </button>
                    {hasChildren && (
                      <button
                        type="button"
                        onClick={() => setMobileExpanded(expanded ? null : item.id)}
                        aria-label={`Expand ${item.label.en}`}
                        className="p-3 min-h-[46px] min-w-[46px] rounded-xl bg-[#FAF9F5] border border-slate-200 text-[#0A1B42] flex items-center justify-center"
                      >
                        <ChevronDown
                          className={`w-4 h-4 transition-transform ${expanded ? 'rotate-180' : ''}`}
                        />
                      </button>
                    )}
                  </div>

                  {hasChildren && expanded && (
                    <div className="pl-4 pt-2 pb-1 space-y-1.5">
                      {item.children!.map((sub, idx) => (
                        <button
                          key={`${sub.route}-${sub.subTab || idx}`}
                          type="button"
                          onClick={() => handleLinkClick(sub.route, sub.subTab)}
                          className="w-full text-left px-3.5 py-2.5 min-h-[44px] rounded-xl text-xs font-bold text-slate-700 hover:bg-[#FAF9F5] hover:text-[#073997]"
                        >
                          {t(sub.label, currentLang)}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </header>
  );
};
