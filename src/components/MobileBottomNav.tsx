import React from 'react';
import { Building2, Compass, Home, Landmark, Users } from 'lucide-react';
import { Lang, RouteId } from '../data/dossier/types';

interface MobileBottomNavProps {
  currentLang: Lang;
  activeRoute: RouteId;
  activeHomeSection: RouteId;
  onJumpHomeSection: (route: RouteId) => void;
  onNavigate: (route: RouteId, subTab?: string, originSectionId?: string) => void;
}

/**
 * iOS & Android Safe-Area-Aware Mobile Bottom Quick Navigation Bar (< md only).
 * Ensures >= 44px thumb-friendly touch targets, zero iOS home-indicator overlap,
 * and instant section/page access across mobile browsers.
 */
export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  currentLang,
  activeRoute,
  activeHomeSection,
  onJumpHomeSection,
  onNavigate
}) => {
  const effectiveActive = activeRoute === 'home' ? activeHomeSection : activeRoute;

  const items: {
    id: RouteId;
    label: { mr: string; en: string; hi: string };
    icon: React.ComponentType<{ className?: string }>;
    action: () => void;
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
      id: 'development',
      label: { mr: 'विकास', en: 'Development', hi: 'विकास' },
      icon: Landmark,
      action: () => onJumpHomeSection('development')
    },
    {
      id: 'jansampark-karyalay',
      label: { mr: 'कार्यालये', en: 'Offices', hi: 'कार्यालय' },
      icon: Building2,
      action: () => onNavigate('jansampark-karyalay', undefined, `home-${activeHomeSection}`)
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
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-[#DCE3EE] shadow-[0_-6px_20px_rgba(10,27,66,0.08)] pb-safe"
    >
      <div className="grid grid-cols-5 items-center px-1.5 py-1">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = effectiveActive === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={item.action}
              aria-current={isActive ? 'page' : undefined}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 transition-all cursor-pointer ${
                isActive
                  ? 'bg-[#FFF033] text-[#0A1B42] ring-1 ring-[#0A1B42]/25 shadow-2xs'
                  : 'text-[#475569] active:bg-[#FAF9F5]'
              }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 ${
                  isActive ? 'text-[#0A1B42]' : 'text-[#475569]'
                }`}
              />
              <span className="text-[8.5px] min-[360px]:text-[9.5px] min-[390px]:text-[10px] tracking-tight font-bold font-marathi leading-none max-w-full">
                {item.label[currentLang]}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
