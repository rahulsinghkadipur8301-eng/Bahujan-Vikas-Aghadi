import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  BarChart3,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  FileSpreadsheet,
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
  Users,
  X
} from 'lucide-react';
import { BvaEmblem } from '../components/BvaEmblem';
import { OpsLang, StaffProfile, opsFetch } from '../components/ops/opsApi';
import { OpsAuthGate } from '../components/ops/OpsAuthGate';
import { OpsOverviewPanel } from '../components/ops/OpsOverviewPanel';
import { OpsMembersPanel } from '../components/ops/OpsMembersPanel';
import { OpsMasterMembersPanel } from '../components/ops/OpsMasterMembersPanel';
import { OpsWardDirectoryPanel } from '../components/ops/OpsWardDirectoryPanel';
import { OpsAnalyticsV7Panel } from '../components/ops/OpsAnalyticsV7Panel';
import { OpsEventsPanel } from '../components/ops/OpsEventsPanel';
import { OpsExportAuditPanel, OpsQrHistoryPanel } from '../components/ops/OpsQrAndExportsPanel';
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
  | 'wards'
  | 'analytics'
  | 'events'
  | 'qr_history'
  | 'cards'
  | 'exports'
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
    en: 'Dashboard',
    mr: 'मुख्य आढावा',
    requiredAnyPermissions: ['overview:read'],
    icon: LayoutDashboard
  },
  {
    id: 'records',
    en: 'Membership Records',
    mr: 'सदस्य नोंदवही',
    requiredAnyPermissions: ['members:list', 'members:lookup'],
    icon: Users
  },
  {
    id: 'wards',
    en: 'Ward Directory',
    mr: 'प्रभाग निर्देशिका',
    requiredAnyPermissions: ['wards:read'],
    icon: MapPin
  },
  {
    id: 'analytics',
    en: 'Advanced Statistics',
    mr: 'प्रगत आकडेवारी',
    requiredAnyPermissions: ['overview:read', 'analytics:demographics'],
    icon: BarChart3
  },
  {
    id: 'events',
    en: 'Events & Attendance',
    mr: 'कार्यक्रम व उपस्थिती',
    requiredAnyPermissions: ['events:read', 'events:checkin'],
    icon: Calendar
  },
  {
    id: 'qr_history',
    en: 'QR Verification Log',
    mr: 'QR पडताळणी इतिहास',
    requiredAnyPermissions: ['qr:inspect'],
    icon: QrCode
  },
  {
    id: 'cards',
    en: 'Quick Lookup & Cards',
    mr: 'त्वरित शोध व कार्ड',
    requiredAnyPermissions: ['members:card_qr_ops', 'members:lookup'],
    icon: Search
  },
  {
    id: 'exports',
    en: 'Reports & Exports',
    mr: 'अहवाल व निर्यात',
    requiredAnyPermissions: ['members:export', 'analytics:demographics', 'audit:read'],
    icon: FileSpreadsheet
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

function parseOpsSubPath(subPath?: string): {
  section: OpsSectionId;
  wardId: string | null;
  checkInEventId: string | null;
} {
  const clean = (subPath || '').replace(/^\/+|\/+$/g, '');
  if (!clean) {
    return { section: 'overview', wardId: null, checkInEventId: null };
  }
  const parts = clean.split('/').filter(Boolean);
  if (parts[0] === 'wards') {
    return { section: 'wards', wardId: parts[1] || null, checkInEventId: null };
  }
  if (parts[0] === 'events') {
    if (parts[1] && parts[2] === 'check-in') {
      return { section: 'events', wardId: null, checkInEventId: parts[1] };
    }
    return { section: 'events', wardId: null, checkInEventId: null };
  }
  if (parts[0] === 'records' || parts[0] === 'members') {
    return { section: 'records', wardId: null, checkInEventId: null };
  }
  if (parts[0] === 'analytics' || parts[0] === 'statistics') {
    return { section: 'analytics', wardId: null, checkInEventId: null };
  }
  if (parts[0] === 'qr') {
    return { section: 'qr_history', wardId: null, checkInEventId: null };
  }
  if (parts[0] === 'exports' || parts[0] === 'reports') {
    return { section: 'exports', wardId: null, checkInEventId: null };
  }
  return { section: 'overview', wardId: null, checkInEventId: null };
}

interface OperationsCentreViewProps {
  initialLang?: OpsLang;
  subPath?: string;
  onExitToPublic: () => void;
}

export const OperationsCentreView: React.FC<OperationsCentreViewProps> = ({
  initialLang = 'en',
  subPath,
  onExitToPublic
}) => {
  const initialRoute = parseOpsSubPath(subPath);
  const [lang, setLang] = useState<OpsLang>(initialLang);
  // Session token is held strictly in React memory — never written to localStorage/sessionStorage
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [staff, setStaff] = useState<StaffProfile | null>(null);
  const [activeSection, setActiveSection] = useState<OpsSectionId>(initialRoute.section);
  const [selectedWardId, setSelectedWardId] = useState<string | null>(initialRoute.wardId);
  const [activeCheckInEventId, setActiveCheckInEventId] = useState<string | null>(
    initialRoute.checkInEventId
  );
  const [wardAdminMode, setWardAdminMode] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const tr = (en: string, mr: string) => (lang === 'mr' ? mr : en);

  // Sync deep route if browser Back/Forward changes subPath
  useEffect(() => {
    const parsed = parseOpsSubPath(subPath);
    if (subPath) {
      setActiveSection(parsed.section);
      setSelectedWardId(parsed.wardId);
      setActiveCheckInEventId(parsed.checkInEventId);
    }
  }, [subPath]);

  const syncBrowserOpsUrl = (pathSuffix: string) => {
    if (typeof window === 'undefined') return;
    const nextUrl = pathSuffix ? `/ops/${pathSuffix.replace(/^\/+/, '')}` : '/ops';
    if (window.location.pathname !== nextUrl) {
      window.history.pushState({ route: 'ops', subTab: pathSuffix }, '', nextUrl);
    }
  };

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

  const navigateSection = (id: OpsSectionId) => {
    setActiveSection(id);
    setMobileDrawerOpen(false);
    if (id !== 'wards') {
      setSelectedWardId(null);
      setWardAdminMode(false);
    }
    if (id !== 'events') {
      setActiveCheckInEventId(null);
    }
    const pathMap: Partial<Record<OpsSectionId, string>> = {
      overview: '',
      records: 'records',
      wards: 'wards',
      analytics: 'analytics',
      events: 'events',
      qr_history: 'qr',
      exports: 'exports'
    };
    if (id in pathMap) {
      syncBrowserOpsUrl(pathMap[id] || '');
    }
  };

  const handleSelectWard = (wardId: string | null) => {
    setSelectedWardId(wardId);
    setWardAdminMode(false);
    syncBrowserOpsUrl(wardId ? `wards/${encodeURIComponent(wardId)}` : 'wards');
  };

  const handleOpenEventCheckIn = (eventId: string | null) => {
    setActiveCheckInEventId(eventId);
    syncBrowserOpsUrl(eventId ? `events/${encodeURIComponent(eventId)}/check-in` : 'events');
  };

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
          // Preserve deep link (e.g. /ops/wards/VVCMC-W01 or /ops/events/:id/check-in) after login!
          const parsed = parseOpsSubPath(subPath);
          setActiveSection(parsed.section);
          setSelectedWardId(parsed.wardId);
          setActiveCheckInEventId(parsed.checkInEventId);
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
        return staff.permissions.includes('members:list') ? (
          <OpsMasterMembersPanel token={sessionToken} staff={staff} lang={lang} />
        ) : (
          <OpsMembersPanel token={sessionToken} staff={staff} lang={lang} mode="records" />
        );
      case 'cards':
        return <OpsMembersPanel token={sessionToken} staff={staff} lang={lang} mode="cards" />;
      case 'wards':
        return (
          <div className="space-y-4">
            {!selectedWardId && staff.permissions.includes('wards:manage') && (
              <div className="flex items-center justify-end">
                <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1 text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => setWardAdminMode(false)}
                    className={`px-3 py-1 rounded-md cursor-pointer ${
                      !wardAdminMode ? 'bg-[#073997] text-white' : 'text-slate-600'
                    }`}
                  >
                    Clickable Ward Directory
                  </button>
                  <button
                    type="button"
                    onClick={() => setWardAdminMode(true)}
                    className={`px-3 py-1 rounded-md cursor-pointer ${
                      wardAdminMode ? 'bg-[#073997] text-white' : 'text-slate-600'
                    }`}
                  >
                    Boundary &amp; Locality Setup
                  </button>
                </div>
              </div>
            )}
            {wardAdminMode && !selectedWardId ? (
              <OpsWardsPanel token={sessionToken} staff={staff} lang={lang} />
            ) : (
              <OpsWardDirectoryPanel
                token={sessionToken}
                staff={staff}
                lang={lang}
                selectedWardId={selectedWardId}
                onSelectWard={handleSelectWard}
              />
            )}
          </div>
        );
      case 'analytics':
        return <OpsAnalyticsV7Panel token={sessionToken} staff={staff} lang={lang} />;
      case 'events':
        return (
          <OpsEventsPanel
            token={sessionToken}
            staff={staff}
            lang={lang}
            activeCheckInEventId={activeCheckInEventId}
            onOpenCheckIn={handleOpenEventCheckIn}
          />
        );
      case 'qr_history':
        return <OpsQrHistoryPanel token={sessionToken} lang={lang} />;
      case 'exports':
        return <OpsExportAuditPanel token={sessionToken} lang={lang} />;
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
                  {tr('System 7.0 · Enterprise Ops', 'अधिकृत व्यवस्थापन कक्ष')}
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
                onClick={() => navigateSection(item.id)}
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
        <header className="sticky top-0 z-30 min-h-[60px] pt-safe bg-white border-b border-slate-200 px-3.5 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              data-testid="ops-mobile-menu-btn"
              onClick={() => setMobileDrawerOpen(true)}
              className="lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-slate-200 text-[#10285D] hover:bg-slate-50 cursor-pointer shrink-0"
              aria-label="Open operations menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-extrabold text-[#10285D] truncate font-marathi">
                {tr('BVA Operations Centre', 'सदस्यत्व व्यवस्थापन केंद्र')}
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
              className="min-h-[44px] sm:min-h-[36px] px-3 py-1.5 rounded-xl sm:rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-[#10285D] cursor-pointer"
            >
              {lang === 'mr' ? 'English' : 'मराठी'}
            </button>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              aria-label={tr('Sign Out', 'बाहेर पडा')}
              className="lg:hidden min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-slate-300 text-xs font-bold text-slate-700 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto pb-safe">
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
            className="relative z-10 w-76 max-w-[86vw] bg-[#10285D] text-white flex flex-col h-full shadow-2xl pt-safe pb-safe"
          >
            <div className="min-h-[60px] px-4 flex items-center justify-between border-b border-white/10">
              <div className="flex items-center gap-2.5 min-w-0">
                <BvaEmblem variant="navbar" size={30} />
                <span className="text-xs font-extrabold truncate font-marathi">
                  {tr('Operations Centre', 'व्यवस्थापन केंद्र')}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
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
                    onClick={() => navigateSection(item.id)}
                    className={`w-full min-h-[46px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-left text-xs font-bold cursor-pointer ${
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
                className="w-full min-h-[46px] flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-white/10 text-xs font-bold text-white cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>{tr('Return to Public Website', 'सार्वजनिक संकेतस्थळावर जा')}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
