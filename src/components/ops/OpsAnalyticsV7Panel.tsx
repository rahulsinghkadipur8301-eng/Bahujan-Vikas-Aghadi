import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Calendar,
  Download,
  Lock,
  PieChart,
  RefreshCw,
  ShieldCheck,
  TrendingUp
} from 'lucide-react';
import { OpsLang, StaffProfile, opsDownloadFile, opsFetch } from './opsApi';
import {
  OpsFilterBuilder,
  UiFilterGroup,
  createEmptyFilterGroup,
  serializeFilterTreeForApi
} from './OpsFilterBuilder';

interface RegistrationAnalyticsResponse {
  timezone: string;
  istToday: string;
  kpis: {
    totalEverCreated: number;
    totalActive: number;
    totalInactive: number;
    totalRevoked: number;
    today: number;
    yesterday: number;
    last7Days: number;
    last30Days: number;
    currentMonth: number;
    selectedMonth: { month: string; count: number } | null;
    customRange: { from: string; to: string; count: number } | null;
    cardsIssued: number;
    cardsRegenerated: number;
    totalCardIssuances: number;
    pendingCorrections: number;
    pendingDuplicates: number;
    failedRegistrationsLogged: number;
  };
  charts: {
    daily: Array<{ date: string; count: number }>;
    weekly: Array<{ week: string; count: number }>;
    monthly: Array<{ month: string; count: number }>;
    cumulative: Array<{ date: string; cumulative: number; added: number }>;
    statusDistribution: Array<{ key: string; label: string; count: number }>;
    wardComparison: Array<{
      wardId: string;
      wardNumber: number | null;
      wardLabel: string;
      total: number;
      active: number;
      today: number;
      last30Days: number;
    }>;
    bloodGroupDistribution?: Array<{
      bloodGroup: string;
      label: string;
      total: number;
      active: number;
    }>;
  };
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

interface DemographicReport {
  generatedAt: string;
  suppressionThreshold: number;
  privacyNotice: string;
  appliedFilterSummary: string;
  matchedTotalSuppressed: boolean;
  matchedTotal: number | null;
  matchedTotalDisplay: string;
  unknownDobCount: number;
  unknownGenderCount: number;
  unknownMotherTongueCount: number;
  byAgeBand: SuppressedBucket[];
  byGender: SuppressedBucket[];
  byMotherTongue: SuppressedBucket[];
}

interface OpsAnalyticsV7PanelProps {
  token: string;
  staff: StaffProfile;
  lang: OpsLang;
  initialView?: 'registrations' | 'demographics';
}

export const OpsAnalyticsV7Panel: React.FC<OpsAnalyticsV7PanelProps> = ({
  token,
  staff,
  lang,
  initialView = 'registrations'
}) => {
  const tr = (en: string, mr: string) => (lang === 'mr' ? mr : en);
  const canSeeDemographics = staff.permissions.includes('analytics:demographics');
  const [subView, setSubView] = useState<'registrations' | 'demographics'>(initialView);

  // Registration analytics state
  const [monthInput, setMonthInput] = useState('');
  const [fromInput, setFromInput] = useState('');
  const [toInput, setToInput] = useState('');
  const [regData, setRegData] = useState<RegistrationAnalyticsResponse | null>(null);
  const [regLoading, setRegLoading] = useState(true);
  const [regError, setRegError] = useState<string | null>(null);
  const [chartTab, setChartTab] = useState<'daily' | 'weekly' | 'monthly' | 'cumulative'>('daily');

  // Demographic aggregate analytics state
  const [demoTree, setDemoTree] = useState<UiFilterGroup>(createEmptyFilterGroup);
  const [demoReport, setDemoReport] = useState<DemographicReport | null>(null);
  const [demoLoading, setDemoLoading] = useState(false);
  const [demoError, setDemoError] = useState<string | null>(null);
  const [exporting, setExporting] = useState<string | null>(null);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  const loadRegistrations = useCallback(async () => {
    setRegLoading(true);
    setRegError(null);
    const qs = new URLSearchParams();
    if (monthInput) qs.set('month', monthInput);
    if (fromInput && toInput) {
      qs.set('from', fromInput);
      qs.set('to', toInput);
    }
    const res = await opsFetch<RegistrationAnalyticsResponse>(
      `/v7/analytics/registrations${qs.toString() ? `?${qs.toString()}` : ''}`,
      { token }
    );
    setRegLoading(false);
    if (!res.ok || !res.data) {
      setRegError(res.message || 'Unable to load registration analytics.');
      return;
    }
    setRegData(res.data);
  }, [token, monthInput, fromInput, toInput]);

  const runDemographics = useCallback(
    async (treeOverride?: UiFilterGroup) => {
      if (!canSeeDemographics) return;
      setDemoLoading(true);
      setDemoError(null);
      const res = await opsFetch<{ report: DemographicReport }>('/v7/analytics/demographics', {
        method: 'POST',
        token,
        body: {
          filterTree: serializeFilterTreeForApi(treeOverride || demoTree)
        }
      });
      setDemoLoading(false);
      if (!res.ok || !res.data) {
        setDemoError(res.message || 'Unable to compute aggregate demographic statistics.');
        return;
      }
      setDemoReport(res.data.report);
    },
    [token, canSeeDemographics, demoTree]
  );

  useEffect(() => {
    void loadRegistrations();
  }, [loadRegistrations]);

  useEffect(() => {
    if (subView === 'demographics' && !demoReport && canSeeDemographics) {
      void runDemographics();
    }
  }, [subView, demoReport, canSeeDemographics, runDemographics]);

  const handleExportDemographics = async (format: 'xlsx' | 'csv' | 'pdf') => {
    setExporting(format);
    setExportNotice(null);
    const res = await opsDownloadFile('/v7/analytics/demographics/export', {
      token,
      body: {
        format,
        filterTree: serializeFilterTreeForApi(demoTree),
        purpose: 'Aggregate demographic analysis export'
      },
      fallbackFilename: `bva-demographics.${format}`
    });
    setExporting(null);
    setExportNotice(
      res.ok ? `Export downloaded (${res.exportId || 'audited'}).` : res.message || 'Export failed.'
    );
  };

  // Render clean SVG bar chart for Daily/Weekly/Monthly/Cumulative
  const renderSeriesBars = () => {
    if (!regData) return null;
    const points: Array<{ label: string; value: number }> =
      chartTab === 'daily'
        ? regData.charts.daily.slice(-30).map((d) => ({ label: d.date.slice(5), value: d.count }))
        : chartTab === 'weekly'
        ? regData.charts.weekly.map((w) => ({ label: w.week.slice(5), value: w.count }))
        : chartTab === 'monthly'
        ? regData.charts.monthly.map((m) => ({ label: m.month, value: m.count }))
        : regData.charts.cumulative.slice(-30).map((c) => ({ label: c.date.slice(5), value: c.cumulative }));

    const maxVal = Math.max(1, ...points.map((p) => p.value));

    return (
      <div className="w-full overflow-x-auto pt-2">
        <div className="min-w-[560px] h-48 flex items-end gap-1.5 border-b border-slate-200 pb-1">
          {points.map((pt) => {
            const pct = Math.max(2, Math.round((pt.value / maxVal) * 100));
            return (
              <div key={pt.label} className="flex-1 flex flex-col items-center justify-end h-full group">
                <span className="text-[10px] font-mono font-bold text-[#10285D] opacity-0 group-hover:opacity-100 transition-opacity mb-0.5">
                  {pt.value}
                </span>
                <div
                  title={`${pt.label}: ${pt.value}`}
                  style={{ height: `${pct}%` }}
                  className={`w-full max-w-[26px] rounded-t transition-colors ${
                    chartTab === 'cumulative'
                      ? 'bg-[#10285D] hover:bg-[#073997]'
                      : 'bg-[#073997] hover:bg-[#D9A404]'
                  }`}
                />
              </div>
            );
          })}
        </div>
        <div className="min-w-[560px] flex items-center justify-between text-[10px] font-mono text-slate-500 pt-1.5">
          <span>{points[0]?.label || ''}</span>
          <span>{points[Math.floor(points.length / 2)]?.label || ''}</span>
          <span>{points[points.length - 1]?.label || ''}</span>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Sub-View Switcher */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-extrabold text-[#10285D]">
            {tr('Advanced Statistics & Privacy-Protected Analytics', 'प्रगत आकडेवारी आणि लोकसंख्याशास्त्रीय विश्लेषण')}
          </h2>
          <p className="text-xs text-slate-500">
            All date boundaries use Asia/Kolkata (IST). Demographic breakdowns are strictly aggregate with &lt;5 small-group suppression.
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1">
          <button
            type="button"
            onClick={() => setSubView('registrations')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold cursor-pointer ${
              subView === 'registrations' ? 'bg-[#073997] text-white' : 'text-slate-600 hover:text-[#10285D]'
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5" />
            {tr('Registration Statistics', 'नोंदणी आकडेवारी')}
          </button>
          {canSeeDemographics && (
            <button
              type="button"
              onClick={() => setSubView('demographics')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold cursor-pointer ${
                subView === 'demographics' ? 'bg-[#073997] text-white' : 'text-slate-600 hover:text-[#10285D]'
              }`}
            >
              <PieChart className="w-3.5 h-3.5" />
              {tr('Aggregate Demographics', 'लोकसंख्याशास्त्र (गोपनीय)')}
            </button>
          )}
        </div>
      </div>

      {/* ================================================================= */}
      {/* VIEW 1: REGISTRATION STATISTICS & DATE-WISE DASHBOARD             */}
      {/* ================================================================= */}
      {subView === 'registrations' && (
        <div className="space-y-4">
          {/* Date & Month Picker Toolbar */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-end gap-3 text-xs">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">Selected Month (IST)</label>
              <input
                type="month"
                value={monthInput}
                onChange={(e) => setMonthInput(e.target.value)}
                className="h-9 px-2.5 rounded-lg border border-slate-300 bg-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">Custom Range From</label>
              <input
                type="date"
                value={fromInput}
                onChange={(e) => setFromInput(e.target.value)}
                className="h-9 px-2.5 rounded-lg border border-slate-300 bg-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">Custom Range To</label>
              <input
                type="date"
                value={toInput}
                onChange={(e) => setToInput(e.target.value)}
                className="h-9 px-2.5 rounded-lg border border-slate-300 bg-white"
              />
            </div>
            <button
              type="button"
              onClick={() => void loadRegistrations()}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-[#073997] hover:bg-[#10285D] text-white font-bold cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Refresh
            </button>
            {regData && (
              <span className="ml-auto text-[11px] font-mono text-slate-500">
                IST Date: {regData.istToday}
              </span>
            )}
          </div>

          {regLoading ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-xs text-slate-500">
              Computing registration KPIs...
            </div>
          ) : regError || !regData ? (
            <div className="bg-rose-50 border border-rose-200 rounded-xl p-5 text-xs font-semibold text-rose-800">
              {regError || 'Registration analytics unavailable.'}
            </div>
          ) : (
            <>
              {/* KPI Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {[
                  { label: 'Total Ever Created', val: regData.kpis.totalEverCreated, tone: 'text-[#073997]' },
                  { label: 'Active Members', val: regData.kpis.totalActive, tone: 'text-emerald-700' },
                  { label: 'Inactive / Revoked', val: regData.kpis.totalInactive + regData.kpis.totalRevoked, tone: 'text-rose-700' },
                  { label: 'Today (IST)', val: regData.kpis.today, tone: 'text-[#10285D]' },
                  { label: 'Yesterday', val: regData.kpis.yesterday, tone: 'text-slate-700' },
                  { label: 'Last 7 Days', val: regData.kpis.last7Days, tone: 'text-slate-700' },
                  { label: 'Last 30 Days', val: regData.kpis.last30Days, tone: 'text-slate-700' },
                  { label: 'Current Month', val: regData.kpis.currentMonth, tone: 'text-[#073997]' },
                  { label: 'Cards Issued', val: regData.kpis.cardsIssued, tone: 'text-slate-800' },
                  { label: 'Cards Regenerated', val: regData.kpis.cardsRegenerated, tone: 'text-amber-700' },
                  { label: 'Pending Duplicates', val: regData.kpis.pendingDuplicates, tone: 'text-amber-700' },
                  { label: 'Failed Reg. Logged', val: regData.kpis.failedRegistrationsLogged, tone: 'text-rose-700' }
                ].map((card) => (
                  <div key={card.label} className="bg-white border border-slate-200 rounded-xl p-3.5">
                    <p className="text-[11px] font-bold text-slate-500">{card.label}</p>
                    <p className={`text-2xl font-extrabold tabular-nums mt-1 ${card.tone}`}>
                      {card.val.toLocaleString('en-IN')}
                    </p>
                  </div>
                ))}
              </div>

              {(regData.kpis.selectedMonth || regData.kpis.customRange) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {regData.kpis.selectedMonth && (
                    <div className="bg-blue-50/70 border border-blue-200 rounded-xl p-4 flex items-center justify-between">
                      <span className="text-xs font-bold text-[#10285D] flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-[#073997]" />
                        Selected Month ({regData.kpis.selectedMonth.month})
                      </span>
                      <span className="text-xl font-extrabold text-[#073997] tabular-nums">
                        {regData.kpis.selectedMonth.count.toLocaleString('en-IN')}
                      </span>
                    </div>
                  )}
                  {regData.kpis.customRange && (
                    <div className="bg-blue-50/70 border border-blue-200 rounded-xl p-4 flex items-center justify-between">
                      <span className="text-xs font-bold text-[#10285D] flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-[#073997]" />
                        Custom Range ({regData.kpis.customRange.from} → {regData.kpis.customRange.to})
                      </span>
                      <span className="text-xl font-extrabold text-[#073997] tabular-nums">
                        {regData.kpis.customRange.count.toLocaleString('en-IN')}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Time-Series Chart */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-extrabold uppercase text-[#10285D] flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-[#073997]" />
                    Registration Trend &amp; Cumulative Growth
                  </h3>
                  <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[11px] font-bold">
                    {(['daily', 'weekly', 'monthly', 'cumulative'] as const).map((tab) => (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setChartTab(tab)}
                        className={`px-2.5 py-1 rounded-md capitalize cursor-pointer ${
                          chartTab === tab ? 'bg-[#10285D] text-white' : 'text-slate-600'
                        }`}
                      >
                        {tab}
                      </button>
                    ))}
                  </div>
                </div>
                {renderSeriesBars()}
              </div>

              {/* Ward Comparison Table */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                <h3 className="text-xs font-extrabold uppercase text-[#10285D]">
                  Ward-Wise Registration Comparison
                </h3>
                {regData.charts.wardComparison.length === 0 ? (
                  <p className="text-xs text-slate-500">No ward registrations yet.</p>
                ) : (
                  <div className="space-y-2">
                    {regData.charts.wardComparison.slice(0, 15).map((w) => {
                      const maxTotal = Math.max(1, regData.charts.wardComparison[0]?.total || 1);
                      const widthPct = Math.max(4, Math.round((w.total / maxTotal) * 100));
                      return (
                        <div key={w.wardId} className="space-y-1 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-slate-700 truncate">{w.wardLabel}</span>
                            <span className="font-mono font-extrabold text-[#10285D] tabular-nums shrink-0">
                              {w.total.toLocaleString('en-IN')} total · {w.active} active · +{w.last30Days} (30d)
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                            <div
                              style={{ width: `${widthPct}%` }}
                              className="h-full rounded-full bg-[#073997]"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Blood Group Distribution */}
              {regData.charts.bloodGroupDistribution && regData.charts.bloodGroupDistribution.length > 0 && (
                <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-xs font-extrabold uppercase text-[#10285D]">
                      {tr('Blood Group Distribution', 'रक्तगट निहाय सदस्य संख्या')}
                    </h3>
                    <span className="text-[11px] text-slate-500">
                      {tr('Displayed on card front · searchable in Master Directory', 'ओळखपत्राच्या समोर छापलेला रक्तगट')}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-9 gap-2.5">
                    {regData.charts.bloodGroupDistribution.map((bg) => (
                      <div
                        key={bg.bloodGroup}
                        className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 flex flex-col justify-between"
                      >
                        <span
                          className={`text-xs font-mono font-extrabold ${
                            bg.bloodGroup === 'UNSPECIFIED' ? 'text-slate-500' : 'text-rose-700'
                          }`}
                        >
                          {bg.label}
                        </span>
                        <span className="text-xl font-extrabold text-[#10285D] tabular-nums mt-1">
                          {bg.total.toLocaleString('en-IN')}
                        </span>
                        <span className="text-[10px] font-semibold text-slate-500 tabular-nums">
                          {bg.active.toLocaleString('en-IN')} active
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* VIEW 2: PRIVACY-PRESERVING AGGREGATE DEMOGRAPHIC ANALYTICS        */}
      {/* ================================================================= */}
      {subView === 'demographics' && canSeeDemographics && (
        <div className="space-y-4">
          <div className="rounded-xl border border-amber-200 bg-amber-50/90 px-4 py-3 flex items-start gap-2.5 text-xs text-amber-950">
            <Lock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <p className="font-extrabold">Strict Aggregate-Only Privacy Architecture</p>
              <p className="text-[11px] text-amber-900 mt-0.5">
                Combined demographic queries (Age, Gender, Mother Tongue) NEVER return individual member names,
                IDs, mobile numbers, addresses, or photographs. Groups smaller than 5 members — plus complementary
                cells and narrow overlapping-range queries — are automatically suppressed.
              </p>
            </div>
          </div>

          <OpsFilterBuilder
            token={token}
            lang={lang}
            mode="demographic"
            scope="demographics"
            value={demoTree}
            onChange={setDemoTree}
            errorMessage={demoError}
            onApply={() => void runDemographics()}
            onClear={() => {
              const empty = createEmptyFilterGroup();
              setDemoTree(empty);
              void runDemographics(empty);
            }}
          />

          {demoLoading ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-xs text-slate-500">
              Computing suppressed aggregate demographic counts...
            </div>
          ) : demoReport ? (
            <div className="space-y-4">
              {/* Summary Banner + Exports */}
              <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <ShieldCheck className="w-6 h-6 text-[#073997]" />
                  <div>
                    <p className="text-[11px] font-bold uppercase text-slate-500">
                      Matched Aggregate Sample ({demoReport.appliedFilterSummary})
                    </p>
                    <p className="text-xl font-extrabold text-[#10285D] tabular-nums">
                      {demoReport.matchedTotalDisplay}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {(['xlsx', 'csv', 'pdf'] as const).map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      disabled={exporting !== null}
                      onClick={() => void handleExportDemographics(fmt)}
                      className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-slate-300 bg-white hover:border-[#073997] text-xs font-bold text-[#10285D] uppercase cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      {exporting === fmt ? '...' : fmt}
                    </button>
                  ))}
                </div>
              </div>

              {exportNotice && (
                <p className="text-xs font-semibold text-emerald-700">{exportNotice}</p>
              )}

              {/* 3 Demographic Breakdown Cards */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {[
                  { title: 'Age Band Distribution', buckets: demoReport.byAgeBand },
                  { title: 'Gender Distribution', buckets: demoReport.byGender },
                  { title: 'Mother Tongue Distribution', buckets: demoReport.byMotherTongue }
                ].map((group) => (
                  <div key={group.title} className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5">
                    <h4 className="text-xs font-extrabold uppercase text-[#10285D]">{group.title}</h4>
                    <div className="divide-y divide-slate-100 text-xs">
                      {group.buckets.map((b) => (
                        <div key={b.key} className="py-2 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-slate-700 truncate">{b.label}</span>
                            <span
                              className={`font-mono text-[11px] font-bold tabular-nums shrink-0 ${
                                b.suppressed ? 'text-amber-700' : 'text-[#10285D]'
                              }`}
                            >
                              {b.displayCount} {!b.suppressed && `· ${b.displayPercentage}`}
                            </span>
                          </div>
                          {!b.suppressed && b.percentage !== null && (
                            <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                              <div
                                style={{ width: `${Math.min(100, Math.max(2, b.percentage))}%` }}
                                className="h-full rounded-full bg-[#073997]"
                              />
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
};
