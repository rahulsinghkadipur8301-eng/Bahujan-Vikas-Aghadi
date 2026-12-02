import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  ChevronRight,
  Download,
  FileSpreadsheet,
  History,
  MapPin,
  Search,
  ShieldCheck,
  Users
} from 'lucide-react';
import { OpsLang, StaffProfile, formatIsoDateTime, opsDownloadFile, opsFetch } from './opsApi';
import { OpsMasterMembersPanel } from './OpsMasterMembersPanel';

interface WardDirectoryItem {
  wardId: string;
  wardNumber: number;
  wardNameEn: string;
  wardNameMr: string;
  jurisdiction: string;
  assemblyConstituency: string;
  boundaryVersion: string;
  verificationStatus: string;
  associatedAreas: string[];
  associatedAreaCount: number;
  totalRegistrations: number;
  activeMemberships: number;
  inactiveMemberships: number;
  newToday: number;
  newYesterday: number;
  newThisWeek: number;
  newThisMonth: number;
  latestRegistrationAt: string | null;
}

interface SuppressedBucket {
  key: string;
  label: string;
  count: number | null;
  displayCount: string;
  percentage: number | null;
  displayPercentage: string;
  suppressed: boolean;
  suppressionReason?: string;
}

interface WardDetailResponse {
  ward: {
    wardId: string;
    wardNumber: number;
    wardNameEn: string;
    wardNameMr: string;
    jurisdiction: string;
    assemblyConstituency: string;
    boundaryVersion: string;
    verificationStatus: string;
    associatedLocalities: Array<{
      localityId: string;
      nameEn: string;
      nameMr: string;
      pinCode: string;
    }>;
  };
  summary: {
    totalRegistrations: number;
    activeMemberships: number;
    inactiveMemberships: number;
    newToday: number;
    newYesterday: number;
    newThisWeek: number;
    newThisMonth: number;
    latestRegistrationAt: string | null;
    sourceCounts: Record<string, number>;
  };
  registrationHistory: Array<{ date: string; count: number; cumulative: number }>;
  demographicSummary: {
    suppressionThreshold: number;
    privacyNotice: string;
    matchedTotalSuppressed: boolean;
    matchedTotalDisplay: string;
    byAgeBand: SuppressedBucket[];
    byGender: SuppressedBucket[];
    byMotherTongue: SuppressedBucket[];
  };
}

type WardDetailTab = 'overview' | 'members' | 'history' | 'stats' | 'reports';

interface OpsWardDirectoryPanelProps {
  token: string;
  staff: StaffProfile;
  lang: OpsLang;
  selectedWardId: string | null;
  onSelectWard: (wardId: string | null) => void;
}

export const OpsWardDirectoryPanel: React.FC<OpsWardDirectoryPanelProps> = ({
  token,
  staff,
  lang,
  selectedWardId,
  onSelectWard
}) => {
  const tr = (en: string, mr: string) => (lang === 'mr' ? mr : en);
  const [wards, setWards] = useState<WardDirectoryItem[]>([]);
  const [istToday, setIstToday] = useState('');
  const [dirLoading, setDirLoading] = useState(true);
  const [dirError, setDirError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [sortField, setSortField] = useState<'wardNumber' | 'totalRegistrations' | 'newToday'>('wardNumber');

  // Ward Detail state
  const [detail, setDetail] = useState<WardDetailResponse | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<WardDetailTab>('overview');
  const [exporting, setExporting] = useState<string | null>(null);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  const canListMembers = staff.permissions.includes('members:list');
  const canExportMembers = staff.permissions.includes('members:export');
  const canSeeDemographics = staff.permissions.includes('analytics:demographics');

  useEffect(() => {
    let active = true;
    const loadDir = async () => {
      setDirLoading(true);
      setDirError(null);
      const res = await opsFetch<{ istToday: string; wards: WardDirectoryItem[] }>('/v7/wards/directory', {
        token
      });
      if (!active) return;
      setDirLoading(false);
      if (!res.ok || !res.data) {
        setDirError(res.message || 'Unable to load Ward Directory.');
        return;
      }
      setWards(res.data.wards);
      setIstToday(res.data.istToday);
    };
    void loadDir();
    return () => {
      active = false;
    };
  }, [token]);

  useEffect(() => {
    if (!selectedWardId) {
      setDetail(null);
      return;
    }
    let active = true;
    const loadDetail = async () => {
      setDetailLoading(true);
      setDetailError(null);
      setActiveTab('overview');
      const res = await opsFetch<WardDetailResponse>(
        `/v7/wards/${encodeURIComponent(selectedWardId)}/detail`,
        { token }
      );
      if (!active) return;
      setDetailLoading(false);
      if (!res.ok || !res.data) {
        setDetailError(res.message || 'Unable to load Ward details.');
        return;
      }
      setDetail(res.data);
    };
    void loadDetail();
    return () => {
      active = false;
    };
  }, [selectedWardId, token]);

  const filteredWards = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = q
      ? wards.filter(
          (w) =>
            w.wardId.toLowerCase().includes(q) ||
            String(w.wardNumber).includes(q) ||
            w.wardNameEn.toLowerCase().includes(q) ||
            w.wardNameMr.toLowerCase().includes(q) ||
            w.associatedAreas.some((a) => a.toLowerCase().includes(q))
        )
      : wards;
    return [...list].sort((a, b) => {
      if (sortField === 'totalRegistrations') return b.totalRegistrations - a.totalRegistrations;
      if (sortField === 'newToday') return b.newToday - a.newToday;
      return a.wardNumber - b.wardNumber;
    });
  }, [wards, search, sortField]);

  const handleWardExport = async (kind: 'members-xlsx' | 'members-csv' | 'demo-xlsx' | 'demo-pdf') => {
    if (!selectedWardId) return;
    setExporting(kind);
    setExportNotice(null);
    let res: { ok: boolean; exportId?: string; message?: string };
    if (kind === 'members-xlsx' || kind === 'members-csv') {
      const format = kind === 'members-xlsx' ? 'xlsx' : 'csv';
      res = await opsDownloadFile('/v7/members/export', {
        token,
        body: {
          format,
          wardId: selectedWardId,
          purpose: `Ward ${selectedWardId} member register report`
        },
        fallbackFilename: `bva-${selectedWardId}-members.${format}`
      });
    } else {
      const format = kind === 'demo-pdf' ? 'pdf' : 'xlsx';
      res = await opsDownloadFile('/v7/analytics/demographics/export', {
        token,
        body: {
          format,
          wardId: selectedWardId,
          purpose: `Ward ${selectedWardId} aggregate demographic summary`
        },
        fallbackFilename: `bva-${selectedWardId}-demographics.${format}`
      });
    }
    setExporting(null);
    setExportNotice(
      res.ok ? `Downloaded ward report (${res.exportId || 'audited'}).` : res.message || 'Export failed.'
    );
  };

  // =========================================================================
  // DEDICATED WARD DETAIL VIEW (/ops/wards/:wardId)
  // =========================================================================
  if (selectedWardId) {
    const wardTitle = detail
      ? `Ward ${String(detail.ward.wardNumber).padStart(2, '0')} · ${detail.ward.wardNameEn}`
      : selectedWardId;

    return (
      <div data-testid="ops-ward-detail-view" className="space-y-4">
        {/* Back Button + Breadcrumbs */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                data-testid="ops-ward-back-btn"
                onClick={() => onSelectWard(null)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-[#10285D] cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                {tr('Back to Ward Directory', 'प्रभाग निर्देशिकेत परत जा')}
              </button>
              <nav className="flex items-center gap-1.5 text-xs text-slate-500 truncate">
                <button
                  type="button"
                  onClick={() => onSelectWard(null)}
                  className="hover:text-[#073997] font-semibold cursor-pointer"
                >
                  {tr('Ward Directory', 'प्रभाग निर्देशिका')}
                </button>
                <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                <span className="font-bold text-[#10285D] truncate">{wardTitle}</span>
              </nav>
            </div>

            {detail && (
              <span className="text-[11px] font-mono text-slate-500">
                {detail.ward.jurisdiction} · {detail.ward.assemblyConstituency} · {detail.ward.boundaryVersion}
              </span>
            )}
          </div>

          {detail && (
            <div>
              <h2 className="text-lg font-extrabold text-[#10285D] font-marathi">
                {lang === 'mr' && detail.ward.wardNameMr
                  ? `प्रभाग ${detail.ward.wardNumber} · ${detail.ward.wardNameMr}`
                  : wardTitle}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {detail.ward.associatedLocalities.map((l) => l.nameEn).join(', ') || 'Verified VVCMC electoral ward'}
              </p>
            </div>
          )}

          {/* 5 Sub-Tabs */}
          <div className="flex items-center gap-1 border-t border-slate-100 pt-3 overflow-x-auto">
            {(
              [
                { id: 'overview', label: tr('Overview', 'आढावा'), icon: MapPin, show: true },
                { id: 'members', label: tr('Member Records', 'सदस्य नोंदी'), icon: Users, show: canListMembers },
                { id: 'history', label: tr('Registration History', 'नोंदणी इतिहास'), icon: History, show: true },
                { id: 'stats', label: tr('Statistics (Suppressed)', 'आकडेवारी'), icon: BarChart3, show: true },
                { id: 'reports', label: tr('Reports', 'अहवाल'), icon: FileSpreadsheet, show: canExportMembers || canSeeDemographics }
              ] as Array<{ id: WardDetailTab; label: string; icon: React.ComponentType<{ className?: string }>; show: boolean }>
            )
              .filter((t) => t.show)
              .map((t) => {
                const Icon = t.icon;
                const active = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTab(t.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-[#073997] text-white'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-[#10285D]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {t.label}
                  </button>
                );
              })}
          </div>
        </div>

        {detailLoading ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-xs text-slate-500">
            Loading ward metrics and records...
          </div>
        ) : detailError || !detail ? (
          <div className="bg-rose-50 border border-rose-200 rounded-xl p-5 text-xs font-semibold text-rose-800">
            {detailError || 'Ward not found.'}
          </div>
        ) : (
          <>
            {/* WARD OVERVIEW TAB */}
            {activeTab === 'overview' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
                  {[
                    { label: 'Total Members', val: detail.summary.totalRegistrations, accent: 'text-[#073997]' },
                    { label: 'Active', val: detail.summary.activeMemberships, accent: 'text-emerald-700' },
                    { label: 'Inactive/Revoked', val: detail.summary.inactiveMemberships, accent: 'text-rose-700' },
                    { label: 'New Today', val: detail.summary.newToday, accent: 'text-[#10285D]' },
                    { label: 'Yesterday', val: detail.summary.newYesterday, accent: 'text-slate-700' },
                    { label: 'This Week', val: detail.summary.newThisWeek, accent: 'text-slate-700' },
                    { label: 'This Month', val: detail.summary.newThisMonth, accent: 'text-slate-700' }
                  ].map((k) => (
                    <div key={k.label} className="bg-white border border-slate-200 rounded-xl p-3.5">
                      <p className="text-[11px] font-bold text-slate-500">{k.label}</p>
                      <p className={`text-2xl font-extrabold tabular-nums mt-1 ${k.accent}`}>
                        {k.val.toLocaleString('en-IN')}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
                    <h3 className="text-xs font-extrabold uppercase text-[#10285D]">
                      Associated Verified Localities ({detail.ward.associatedLocalities.length})
                    </h3>
                    <div className="flex flex-wrap gap-1.5">
                      {detail.ward.associatedLocalities.map((loc) => (
                        <span
                          key={loc.localityId}
                          className="px-2.5 py-1 rounded-md bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700"
                        >
                          {loc.nameEn} {loc.pinCode ? `(${loc.pinCode})` : ''}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
                    <h3 className="text-xs font-extrabold uppercase text-[#10285D]">
                      Enrollment Source Breakdown
                    </h3>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      {Object.entries(detail.summary.sourceCounts).map(([src, cnt]) => (
                        <div key={src} className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-50 border border-slate-200">
                          <span className="font-semibold text-slate-600">{src}</span>
                          <span className="font-mono font-extrabold text-[#10285D] tabular-nums">{cnt}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* WARD MEMBER RECORDS TAB — Reuses OpsMasterMembersPanel preserving filters/pagination */}
            {activeTab === 'members' && canListMembers && (
              <OpsMasterMembersPanel
                token={token}
                staff={staff}
                lang={lang}
                lockedWardId={detail.ward.wardId}
                lockedWardLabel={wardTitle}
              />
            )}

            {/* WARD REGISTRATION HISTORY TAB */}
            {activeTab === 'history' && (
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                <h3 className="text-xs font-extrabold uppercase text-[#10285D]">
                  Date-Wise Ward Registration History (Asia/Kolkata IST)
                </h3>
                {detail.registrationHistory.length === 0 ? (
                  <p className="text-xs text-slate-500">No registrations recorded in this ward yet.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-left text-[11px] font-bold text-slate-500">
                          <th className="py-2 pr-4">Date (IST)</th>
                          <th className="py-2 pr-4 text-right">New Registrations</th>
                          <th className="py-2 text-right">Cumulative Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {[...detail.registrationHistory].reverse().map((row) => (
                          <tr key={row.date}>
                            <td className="py-2 pr-4 font-mono font-semibold text-slate-700">{row.date}</td>
                            <td className="py-2 pr-4 text-right font-bold text-[#073997] tabular-nums">+{row.count}</td>
                            <td className="py-2 text-right font-bold text-[#10285D] tabular-nums">{row.cumulative}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* WARD PRIVACY-PRESERVING STATISTICS TAB */}
            {activeTab === 'stats' && (
              <div className="space-y-4">
                <div className="rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 flex items-start gap-2.5 text-xs text-amber-950">
                  <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">Privacy-Protected Ward Aggregate Statistics (Threshold &lt;{detail.demographicSummary.suppressionThreshold})</p>
                    <p className="text-[11px] text-amber-900 mt-0.5">{detail.demographicSummary.privacyNotice}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                  {[
                    { title: 'Age Band Breakdown', rows: detail.demographicSummary.byAgeBand },
                    { title: 'Gender Breakdown', rows: detail.demographicSummary.byGender },
                    { title: 'Mother Tongue Breakdown', rows: detail.demographicSummary.byMotherTongue }
                  ].map((sec) => (
                    <div key={sec.title} className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5">
                      <h4 className="text-xs font-extrabold uppercase text-[#10285D]">{sec.title}</h4>
                      <div className="divide-y divide-slate-100 text-xs">
                        {sec.rows.map((b) => (
                          <div key={b.key} className="py-2 flex items-center justify-between gap-2">
                            <span className="font-medium text-slate-700 truncate">{b.label}</span>
                            <span
                              className={`font-mono text-[11px] font-bold tabular-nums shrink-0 ${
                                b.suppressed ? 'text-amber-700' : 'text-[#10285D]'
                              }`}
                            >
                              {b.displayCount} {!b.suppressed && `(${b.displayPercentage})`}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* WARD REPORTS TAB */}
            {activeTab === 'reports' && (
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                <div>
                  <h3 className="text-sm font-extrabold text-[#10285D]">Audited Ward Reports</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Every export is recorded in the Export Audit Log with staff identity, timestamp, and filter scope.
                  </p>
                </div>

                {exportNotice && (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">
                    {exportNotice}
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {canExportMembers && (
                    <div className="border border-slate-200 rounded-xl p-4 space-y-3">
                      <h4 className="text-xs font-extrabold uppercase text-[#10285D]">
                        Ward Operational Member Register
                      </h4>
                      <p className="text-xs text-slate-600">
                        Exports authorized operational member fields for {wardTitle}. Formula-injection sanitized, UTF-8 Marathi/Hindi/Gujarati safe.
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={exporting !== null}
                          onClick={() => void handleWardExport('members-xlsx')}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#073997] text-white text-xs font-bold cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Download Excel (.xlsx)
                        </button>
                        <button
                          type="button"
                          disabled={exporting !== null}
                          onClick={() => void handleWardExport('members-csv')}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-bold cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Download CSV (.csv)
                        </button>
                      </div>
                    </div>
                  )}

                  {canSeeDemographics && (
                    <div className="border border-slate-200 rounded-xl p-4 space-y-3">
                      <h4 className="text-xs font-extrabold uppercase text-[#10285D]">
                        Ward Aggregate Demographic Report (Zero PII)
                      </h4>
                      <p className="text-xs text-slate-600">
                        Exports suppressed aggregate age, gender, and mother tongue counts (&lt;5 cells masked) for {wardTitle}.
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={exporting !== null}
                          onClick={() => void handleWardExport('demo-xlsx')}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#10285D] text-white text-xs font-bold cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Download Excel (.xlsx)
                        </button>
                        <button
                          type="button"
                          disabled={exporting !== null}
                          onClick={() => void handleWardExport('demo-pdf')}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-bold cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Download Summary PDF
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    );
  }

  // =========================================================================
  // CLICKABLE WARD DIRECTORY TABLE VIEW
  // =========================================================================
  return (
    <div data-testid="ops-ward-directory" className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-extrabold text-[#10285D]">
            {tr('Verified Ward Directory (Clickable)', 'प्रमाणित प्रभाग निर्देशिका')}
          </h2>
          <p className="text-xs text-slate-500">
            {tr(
              `Click any ward to open its dedicated dashboard, member register, registration history, and reports · IST Date: ${istToday || '—'}`,
              `कोणत्याही प्रभागावर क्लिक करून त्याचा संपूर्ण आढावा आणि सदस्य नोंदवही उघडा.`
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={tr('Filter wards or localities...', 'प्रभाग किंवा परिसर शोधा...')}
              className="h-9 pl-9 pr-3 rounded-lg border border-slate-300 text-xs bg-white w-56"
            />
          </div>
          <select
            value={sortField}
            onChange={(e) => setSortField(e.target.value as 'wardNumber' | 'totalRegistrations' | 'newToday')}
            className="h-9 px-2.5 rounded-lg border border-slate-300 text-xs font-bold text-slate-700 bg-white"
          >
            <option value="wardNumber">Sort: Ward Number</option>
            <option value="totalRegistrations">Sort: Highest Total</option>
            <option value="newToday">Sort: Most Active Today</option>
          </select>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {dirError && (
          <div className="p-4 text-xs font-semibold text-rose-700 bg-rose-50">{dirError}</div>
        )}
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold uppercase tracking-wide text-slate-600">
              <tr>
                <th className="px-3 py-2.5 text-left">Ward</th>
                <th className="px-3 py-2.5 text-left">Ward Name &amp; Associated Areas</th>
                <th className="px-3 py-2.5 text-right">Total</th>
                <th className="px-3 py-2.5 text-right">Active</th>
                <th className="px-3 py-2.5 text-right">Today</th>
                <th className="px-3 py-2.5 text-right">Yesterday</th>
                <th className="px-3 py-2.5 text-right">This Week</th>
                <th className="px-3 py-2.5 text-right">This Month</th>
                <th className="px-3 py-2.5 text-left">Latest Reg.</th>
                <th className="px-3 py-2.5 text-right">Open</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {dirLoading ? (
                <tr>
                  <td colSpan={10} className="px-4 py-10 text-center text-slate-500">
                    Loading verified wards...
                  </td>
                </tr>
              ) : filteredWards.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-10 text-center text-slate-500">
                    No wards match your filter.
                  </td>
                </tr>
              ) : (
                filteredWards.map((w) => (
                  <tr
                    key={w.wardId}
                    onClick={() => onSelectWard(w.wardId)}
                    className="hover:bg-blue-50/50 cursor-pointer transition-colors"
                  >
                    <td className="px-3 py-2.5 font-mono font-extrabold text-[#073997] whitespace-nowrap">
                      W{String(w.wardNumber).padStart(2, '0')}
                    </td>
                    <td className="px-3 py-2.5 min-w-[220px]">
                      <p className="font-bold text-[#15243A]">
                        {lang === 'mr' && w.wardNameMr ? w.wardNameMr : w.wardNameEn}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate max-w-[300px]">
                        {w.associatedAreas.join(', ') || w.assemblyConstituency}
                      </p>
                    </td>
                    <td className="px-3 py-2.5 text-right font-extrabold text-[#10285D] tabular-nums">
                      {w.totalRegistrations.toLocaleString('en-IN')}
                    </td>
                    <td className="px-3 py-2.5 text-right font-semibold text-emerald-700 tabular-nums">
                      {w.activeMemberships.toLocaleString('en-IN')}
                    </td>
                    <td className="px-3 py-2.5 text-right font-semibold tabular-nums">{w.newToday}</td>
                    <td className="px-3 py-2.5 text-right text-slate-600 tabular-nums">{w.newYesterday}</td>
                    <td className="px-3 py-2.5 text-right text-slate-600 tabular-nums">{w.newThisWeek}</td>
                    <td className="px-3 py-2.5 text-right text-slate-600 tabular-nums">{w.newThisMonth}</td>
                    <td className="px-3 py-2.5 text-slate-600 whitespace-nowrap tabular-nums">
                      {formatIsoDateTime(w.latestRegistrationAt)}
                    </td>
                    <td className="px-3 py-2.5 text-right whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-300 bg-white text-[11px] font-bold text-[#073997]">
                        View <ChevronRight className="w-3 h-3" />
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
