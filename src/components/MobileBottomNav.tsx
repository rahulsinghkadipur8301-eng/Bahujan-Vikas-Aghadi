import React from 'react';
import { Compass, Home, IdCard, Landmark, Users } from 'lucide-react';
import { Lang, RouteId } from '../data/dossier/types';

interface MobileBottomNavProps {
  currentLang: Lang;
  activeRoute: RouteId;
  activeHomeSection: RouteId;
  onJumpHomeSection: (route: RouteId) => void;
  onJumpMembership: () => void;
  onNavigate: (route: RouteId, subTab?: string, originSectionId?: string) => void;
}

/**
 * iOS & Android Safe-Area-Aware Mobile Bottom Quick Navigation Bar (< md only).
 * Features a dedicated thumb-zone Membership Card button for instant mobile enrollment
 * alongside Home, Leaders, Development, and Explore Map (< 15% mobile viewport height).
 */
export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  currentLang,
  activeRoute,
  activeHomeSection,
  onJumpHomeSection,
  onJumpMembership
}) => {
  const effectiveActive = activeRoute === 'home' ? activeHomeSection : activeRoute;

  const items: {
    id: string;
    label: { mr: string; en: string; hi: string };
    icon: React.ComponentType<{ className?: string }>;
    action: () => void;
    isMembership?: boolean;
  }[] = [
    {
      id: 'home',
      label: { mr: 'मुख्य', en: 'Home', hi: 'होम' },
      icon: Home,
      action: () => onJumpHomeSection('home')
    },
    {
      id: 'leadership',
      label: { mr: 'नेतृत्व', en: 'Leaders', hi: 'नेतृत्व' },
      icon: Users,
      action: () => onJumpHomeSection('leadership')
    },
    {
      id: 'bva-membership',
      label: { mr: 'सदस्यत्व', en: 'Member', hi: 'सदस्य' },
      icon: IdCard,
      action: onJumpMembership,
      isMembership: true
    },
    {
      id: 'development',
      label: { mr: 'विकास', en: 'Work', hi: 'विकास' },
      icon: Landmark,
      action: () => onJumpHomeSection('development')
    },
    {
      id: 'explore',
      label: { mr: 'नकाशा', en: 'Explore', hi: 'नक्शा' },
      icon: Compass,
      action: () => onJumpHomeSection('explore')
    }
  ];

  return (
    <nav
      aria-label="Mobile Quick Navigation"
      data-testid="mobile-bottom-nav"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/96 backdrop-blur-md border-t border-[#DCE3EE] shadow-[0_-6px_20px_rgba(10,27,66,0.08)] pb-safe"
    >
      <div className="grid grid-cols-5 items-center gap-1 px-1.5 py-1">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = !item.isMembership && effectiveActive === item.id;
          return (
            <button
              key={item.id}
              type="button"
              data-testid={item.isMembership ? 'mobile-nav-membership-btn' : undefined}
              onClick={item.action}
              aria-current={isActive ? 'page' : undefined}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 transition-all cursor-pointer ${
                item.isMembership
                  ? 'bg-[#073997] text-white shadow-xs ring-1 ring-[#F2CA52]/70 active:scale-[0.97]'
                  : isActive
                  ? 'bg-[#FFF033] text-[#0A1B42] ring-1 ring-[#0A1B42]/25 shadow-2xs'
                  : 'text-[#475569] active:bg-[#FAF9F5]'
              }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 ${
                  item.isMembership
                    ? 'text-[#F2CA52]'
                    : isActive
                    ? 'text-[#0A1B42]'
                    : 'text-[#475569]'
                }`}
              />
              <span className="text-[9px] min-[360px]:text-[9.5px] min-[390px]:text-[10px] tracking-tight font-bold font-marathi leading-none max-w-full truncate">
                {item.label[currentLang]}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
