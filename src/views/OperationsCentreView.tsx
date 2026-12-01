import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  FileWarning,
  GitBranch,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  QrCode,
  Search,
  Tag,
  UserCheck,
  X
} from 'lucide-react';
import { BvaEmblem } from '../components/BvaEmblem';
import { OpsLang, StaffProfile, opsFetch } from '../components/ops/opsApi';
import { OpsAuthGate } from '../components/ops/OpsAuthGate';
import { OpsOverviewPanel } from '../components/ops/OpsOverviewPanel';
import { OpsMembersPanel } from '../components/ops/OpsMembersPanel';
import { OpsRepresentativesPanel, OpsWardsPanel } from '../components/ops/OpsWardsAndRepsPanel';
import { OpsReferralRegistryPanel } from '../components/ops/OpsReferralRegistryPanel';
import {
  OpsDuplicatesPanel,
  OpsHealthPanel,
  OpsReferralsPanel,
  OpsStaffAndAuditPanel,
  OpsSupportPanel
} from '../components/ops/OpsGovernancePanel';

type OpsSectionId =
  | 'overview'
  | 'records'
  | 'cards'
  | 'wards'
  | 'representatives'
  | 'referral_codes'
  | 'referrals'
  | 'duplicates'
  | 'support'
  | 'staff_audit'
  | 'health';

interface NavItemConfig {
  id: OpsSectionId;
  en: string;
  mr: string;
  requiredAnyPermissions: string[];
  icon: React.ComponentType<{ className?: string }>;
}

const OPS_NAV_ITEMS: NavItemConfig[] = [
  {
    id: 'overview',
    en: 'Overview Dashboard',
    mr: 'मुख्य आढावा',
    requiredAnyPermissions: ['overview:read'],
    icon: LayoutDashboard
  },
  {
    id: 'records',
    en: 'Membership Records',
    mr: 'सदस्य नोंदी',
    requiredAnyPermissions: ['members:lookup'],
    icon: Search
  },
  {
    id: 'cards',
    en: 'Card & QR Operations',
    mr: 'कार्ड व QR व्यवस्थापन',
    requiredAnyPermissions: ['members:card_qr_ops', 'members:lookup'],
    icon: QrCode
  },
  {
    id: 'wards',
    en: 'Ward Directory',
    mr: 'प्रभाग निर्देशिका',
    requiredAnyPermissions: ['wards:read'],
    icon: MapPin
  },
  {
    id: 'representatives',
    en: 'Representatives & Codes',
    mr: 'प्रतिनिधी संदर्भ कोड',
    requiredAnyPermissions: ['reps:read'],
    icon: UserCheck
  },
  {
    id: 'referral_codes',
    en: 'Named & Global Codes',
    mr: 'व्यक्तिनिहाय संदर्भ कोड',
    requiredAnyPermissions: ['referrals:read'],
    icon: Tag
  },
  {
    id: 'referrals',
    en: 'Referrals & Reconciliation',
    mr: 'संदर्भ व स्रोत मेळ',
    requiredAnyPermissions: ['referrals:read'],
    icon: GitBranch
  },
  {
    id: 'duplicates',
    en: 'Duplicate Review',
    mr: 'दुबार नोंदणी तपासणी',
    requiredAnyPermissions: ['duplicates:read'],
    icon: FileWarning
  },
  {
    id: 'support',
    en: 'Member Support',
    mr: 'सदस्य सहाय्य',
    requiredAnyPermissions: ['support:read'],
    icon: HelpCircle
  },
  {
    id: 'staff_audit',
    en: 'Staff & Audit Logs',
    mr: 'कर्मचारी व ऑडिट लॉग',
    requiredAnyPermissions: ['staff:read', 'audit:read'],
    icon: ClipboardList
  },
  {
    id: 'health',
    en: 'System Health',
    mr: 'प्रणाली स्थिती',
    requiredAnyPermissions: ['health:read'],
    icon: Activity
  }
];

interface OperationsCentreViewProps {
  initialLang?: OpsLang;
  onExitToPublic: () => void;
}

export const OperationsCentreView: React.FC<OperationsCentreViewProps> = ({
  initialLang = 'en',
  onExitToPublic
}) => {
  const [lang, setLang] = useState<OpsLang>(initialLang);
  // Session token is held strictly in React memory — never written to localStorage/sessionStorage
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [staff, setStaff] = useState<StaffProfile | null>(null);
  const [activeSection, setActiveSection] = useState<OpsSectionId>('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const tr = (en: string, mr: string) => (lang === 'mr' ? mr : en);

  useEffect(() => {
    document.title =
      lang === 'mr'
        ? 'सदस्यत्व व्यवस्थापन केंद्र · BVA Membership Operations Centre'
        : 'BVA Membership Operations Centre · सदस्यत्व व्यवस्थापन केंद्र';
  }, [lang]);

  const permittedNavItems = useMemo(() => {
    if (!staff) return [];
    return OPS_NAV_ITEMS.filter((item) =>
      item.requiredAnyPermissions.some((perm) => staff.permissions.includes(perm))
    );
  }, [staff]);

  useEffect(() => {
    if (permittedNavItems.length > 0 && !permittedNavItems.some((i) => i.id === activeSection)) {
      setActiveSection(permittedNavItems[0].id);
    }
  }, [permittedNavItems, activeSection]);

  const handleSignOut = async () => {
    if (sessionToken) {
      await opsFetch('/auth/logout', { method: 'POST', token: sessionToken });
    }
    setSessionToken(null);
    setStaff(null);
    setMobileDrawerOpen(false);
  };

  if (!sessionToken || !staff) {
    return (
      <OpsAuthGate
        lang={lang}
        onToggleLang={() => setLang((prev) => (prev === 'mr' ? 'en' : 'mr'))}
        onAuthenticated={(token, profile) => {
          setSessionToken(token);
          setStaff(profile);
          setActiveSection('overview');
        }}
        onExitToPublic={onExitToPublic}
      />
    );
  }

  const renderSection = () => {
    switch (activeSection) {
      case 'overview':
        return <OpsOverviewPanel token={sessionToken} lang={lang} />;
      case 'records':
        return <OpsMembersPanel token={sessionToken} staff={staff} lang={lang} mode="records" />;
      case 'cards':
        return <OpsMembersPanel token={sessionToken} staff={staff} lang={lang} mode="cards" />;
      case 'wards':
        return <OpsWardsPanel token={sessionToken} staff={staff} lang={lang} />;
      case 'representatives':
        return <OpsRepresentativesPanel token={sessionToken} staff={staff} lang={lang} />;
      case 'referral_codes':
        return <OpsReferralRegistryPanel token={sessionToken} staff={staff} lang={lang} />;
      case 'referrals':
        return <OpsReferralsPanel token={sessionToken} staff={staff} lang={lang} />;
      case 'duplicates':
        return <OpsDuplicatesPanel token={sessionToken} staff={staff} lang={lang} />;
      case 'support':
        return <OpsSupportPanel token={sessionToken} staff={staff} lang={lang} />;
      case 'staff_audit':
        return <OpsStaffAndAuditPanel token={sessionToken} staff={staff} lang={lang} />;
      case 'health':
        return <OpsHealthPanel token={sessionToken} lang={lang} />;
      default:
        return <OpsOverviewPanel token={sessionToken} lang={lang} />;
    }
  };

  return (
    <div
      data-testid="ops-console-shell"
      className="min-h-[100dvh] bg-[#F7F9FC] text-[#15243A] flex flex-col lg:flex-row font-sans"
    >
      {/* Desktop Collapsible Left Sidebar (#10285D Deep Navy) */}
      <aside
        className={`hidden lg:flex flex-col bg-[#10285D] text-white shrink-0 border-r border-white/10 transition-[width] duration-200 ${
          sidebarCollapsed ? 'w-20' : 'w-68'
        }`}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-white/10">
          <div className="flex items-center gap-2.5 min-w-0">
            <BvaEmblem variant="navbar" size={32} />
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <p className="text-xs font-extrabold tracking-tight text-white truncate font-marathi">
                  {tr('BVA Operations Centre', 'सदस्यत्व व्यवस्थापन केंद्र')}
                </p>
                <p className="text-[10px] text-slate-300 truncate">
                  {tr('Enterprise Membership Ops', 'अधिकृत व्यवस्थापन कक्ष')}
                </p>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {sidebarCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        <nav className="flex-1 py-3 px-2.5 space-y-1 overflow-y-auto" aria-label="Operations sections">
          {permittedNavItems.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                data-testid={`ops-nav-${item.id}`}
                onClick={() => setActiveSection(item.id)}
                title={lang === 'mr' ? item.mr : item.en}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-xs font-bold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#073997] text-white border-l-[3px] border-[#FFEB00] shadow-xs'
                    : 'text-slate-200 hover:bg-white/10 hover:text-white border-l-[3px] border-transparent'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#FFEB00]' : 'text-slate-300'}`} />
                {!sidebarCollapsed && (
                  <span className="truncate font-marathi">{lang === 'mr' ? item.mr : item.en}</span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/10 space-y-2">
          {!sidebarCollapsed && (
            <div className="rounded-xl bg-white/8 px-3 py-2 text-[11px]">
              <p className="font-bold text-white truncate">{staff.fullName}</p>
              <p className="text-slate-300 truncate">{lang === 'mr' ? staff.roleLabel.mr : staff.roleLabel.en}</p>
            </div>
          )}
          <button
            type="button"
            onClick={onExitToPublic}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-white cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
            {!sidebarCollapsed && <span>{tr('Public Website', 'सार्वजनिक संकेतस्थळ')}</span>}
          </button>
          <button
            type="button"
            data-testid="ops-signout-btn"
            onClick={() => void handleSignOut()}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-white/15 hover:bg-rose-500/20 text-xs font-semibold text-slate-200 hover:text-white cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            {!sidebarCollapsed && <span>{tr('Sign Out', 'बाहेर पडा')}</span>}
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar (Mobile Drawer Trigger + Official Interface Name + Language + Session Info) */}
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              data-testid="ops-mobile-menu-btn"
              onClick={() => setMobileDrawerOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-[#10285D] hover:bg-slate-50 cursor-pointer"
              aria-label="Open operations menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-extrabold text-[#10285D] truncate font-marathi">
                {tr('BVA Membership Operations Centre', 'सदस्यत्व व्यवस्थापन केंद्र')}
              </h1>
              <p className="text-[11px] text-slate-500 truncate hidden sm:block">
                {staff.email} · {lang === 'mr' ? staff.roleLabel.mr : staff.roleLabel.en}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              data-testid="ops-lang-toggle"
              onClick={() => setLang((prev) => (prev === 'mr' ? 'en' : 'mr'))}
              className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-[#10285D] cursor-pointer"
            >
              {lang === 'mr' ? 'English' : 'मराठी'}
            </button>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="lg:hidden inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-bold text-slate-700 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </header>

        {/* Active Workspace */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {renderSection()}
        </main>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#10285D]/50 backdrop-blur-[2px]"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <div
            data-testid="ops-mobile-drawer"
            className="relative z-10 w-72 max-w-[85vw] bg-[#10285D] text-white flex flex-col h-full shadow-2xl"
          >
            <div className="h-16 px-4 flex items-center justify-between border-b border-white/10">
              <div className="flex items-center gap-2.5 min-w-0">
                <BvaEmblem variant="navbar" size={30} />
                <span className="text-xs font-extrabold truncate font-marathi">
                  {tr('Operations Centre', 'व्यवस्थापन केंद्र')}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
                aria-label="Close operations menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {permittedNavItems.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-testid={`ops-mobile-nav-${item.id}`}
                    onClick={() => {
                      setActiveSection(item.id);
                      setMobileDrawerOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-xs font-bold cursor-pointer ${
                      active
                        ? 'bg-[#073997] text-white border-l-[3px] border-[#FFEB00]'
                        : 'text-slate-200 hover:bg-white/10 border-l-[3px] border-transparent'
                    }`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#FFEB00]' : 'text-slate-300'}`} />
                    <span className="font-marathi">{lang === 'mr' ? item.mr : item.en}</span>
                  </button>
                );
              })}
            </nav>

            <div className="p-3 border-t border-white/10 space-y-2">
              <button
                type="button"
                onClick={onExitToPublic}
                className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg bg-white/10 text-xs font-bold text-white cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{tr('Return to Public Website', 'सार्वजनिक संकेतस्थळावर जा')}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
