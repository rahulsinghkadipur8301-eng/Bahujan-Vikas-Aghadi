import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Columns,
  Download,
  Filter,
  Search,
  SlidersHorizontal
} from 'lucide-react';
import { OpsLang, StaffProfile, formatIsoDateTime, opsDownloadFile, opsFetch } from './opsApi';
import {
  OpsFilterBuilder,
  UiFilterGroup,
  countFilterConditions,
  createEmptyFilterGroup,
  serializeFilterTreeForApi
} from './OpsFilterBuilder';
import { OpsMemberProfileDrawer } from './OpsMemberProfileDrawer';

interface MemberTableRow {
  membershipCode: string;
  fullName: string;
  photoUrl: string;
  mobileNumber?: string | null;
  mobileMasked: string;
  dateOfBirth: string;
  age: number | null;
  bloodGroup: string | null;
  gender: string;
  motherTongue: string;
  address: string;
  pinCode: string;
  wardId: string | null;
  wardNumber: number | null;
  wardName: string;
  locality: string;
  stationTown: string;
  cardLanguage: string;
  issuedAt: string;
  registrationDate: string;
  registrationTime: string;
  recordStatus: string;
  primaryEnrollmentSource: string;
  referralCodeUsed: string;
  cardVersion: number;
  cardStatus: string;
  correctionStatus: string;
  updatedAt: string;
}

interface QueryResponse {
  items: MemberTableRow[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  filterSummary: string;
  piiAuthorized: boolean;
}

const ALL_TABLE_COLUMNS: Array<{ key: string; label: string; sortKey?: string; defaultOn?: boolean }> = [
  { key: 'photo', label: 'Photo', defaultOn: true },
  { key: 'membershipCode', label: 'Membership ID', sortKey: 'membershipCode', defaultOn: true },
  { key: 'fullName', label: 'Full Name', sortKey: 'fullName', defaultOn: true },
  { key: 'mobileMasked', label: 'Mobile Number', defaultOn: true },
  { key: 'bloodGroup', label: 'Blood Group', sortKey: 'bloodGroup', defaultOn: true },
  { key: 'ward', label: 'Ward', sortKey: 'wardNumber', defaultOn: true },
  { key: 'locality', label: 'Locality', sortKey: 'locality', defaultOn: true },
  { key: 'pinCode', label: 'PIN', defaultOn: false },
  { key: 'cardLanguage', label: 'Card Lang', defaultOn: false },
  { key: 'issuedAt', label: 'Registered (IST)', sortKey: 'issuedAt', defaultOn: true },
  { key: 'recordStatus', label: 'Status', sortKey: 'recordStatus', defaultOn: true },
  { key: 'cardStatus', label: 'Card', defaultOn: true },
  { key: 'primaryEnrollmentSource', label: 'Source', defaultOn: false },
  { key: 'correctionStatus', label: 'Correction', defaultOn: false }
];

const DEFAULT_COLUMNS = ALL_TABLE_COLUMNS.filter((c) => c.defaultOn).map((c) => c.key);

interface OpsMasterMembersPanelProps {
  token: string;
  staff: StaffProfile;
  lang: OpsLang;
  lockedWardId?: string;
  lockedWardLabel?: string;
}

export const OpsMasterMembersPanel: React.FC<OpsMasterMembersPanelProps> = ({
  token,
  staff,
  lang,
  lockedWardId,
  lockedWardLabel
}) => {
  const tr = (en: string, mr: string) => (lang === 'mr' ? mr : en);
  const canExport = staff.permissions.includes('members:export');
  const canSeePii = staff.permissions.includes('members:reveal_pii');
  const canEditDetails = staff.permissions.includes('members:edit_details');

  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [sortBy, setSortBy] = useState('issuedAt');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [filterOpen, setFilterOpen] = useState(false);
  const [filterTree, setFilterTree] = useState<UiFilterGroup>(createEmptyFilterGroup);
  const [appliedFilterTree, setAppliedFilterTree] = useState<UiFilterGroup>(createEmptyFilterGroup);
  const [visibleColumns, setVisibleColumns] = useState<string[]>(DEFAULT_COLUMNS);
  const [columnsMenuOpen, setColumnsMenuOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<QueryResponse | null>(null);
  const [selectedCode, setSelectedCode] = useState<string | null>(null);

  // Quick legacy mobile backfill modal state
  const [quickMobileRow, setQuickMobileRow] = useState<{
    membershipCode: string;
    fullName: string;
    mobileMasked: string;
  } | null>(null);
  const [quickMobileInput, setQuickMobileInput] = useState('');
  const [quickMobileBusy, setQuickMobileBusy] = useState(false);
  const [quickMobileError, setQuickMobileError] = useState<string | null>(null);

  // Export dialog state
  const [exportOpen, setExportOpen] = useState(false);
  const [exportFormat, setExportFormat] = useState<'xlsx' | 'csv'>('xlsx');
  const [exportPurpose, setExportPurpose] = useState('');
  const [exporting, setExporting] = useState(false);
  const [exportMsg, setExportMsg] = useState<string | null>(null);

  const runQuery = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await opsFetch<QueryResponse>('/v7/members/query', {
      method: 'POST',
      token,
      body: {
        page,
        pageSize,
        search: appliedSearch,
        wardId: lockedWardId || undefined,
        sortBy,
        sortDir,
        filterTree: serializeFilterTreeForApi(appliedFilterTree)
      }
    });
    setLoading(false);
    if (!res.ok || !res.data) {
      setError(res.message || 'Unable to load membership records.');
      return;
    }
    setData(res.data);
  }, [token, page, pageSize, appliedSearch, lockedWardId, sortBy, sortDir, appliedFilterTree]);

  useEffect(() => {
    void runQuery();
  }, [runQuery]);

  const handleSort = (key?: string) => {
    if (!key) return;
    if (sortBy === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(key);
      setSortDir('desc');
    }
    setPage(1);
  };

  const toggleColumn = (key: string) => {
    setVisibleColumns((prev) =>
      prev.includes(key) ? (prev.length > 2 ? prev.filter((k) => k !== key) : prev) : [...prev, key]
    );
  };

  const handleExport = async () => {
    setExporting(true);
    setExportMsg(null);
    const canSeePii = staff.permissions.includes('members:reveal_pii');
    const exportCols = [
      'membershipCode',
      'fullName',
      canSeePii ? 'mobileNumber' : 'mobileMasked',
      'bloodGroup',
      'wardNumber',
      'wardName',
      'locality',
      'stationTown',
      'pinCode',
      'cardLanguage',
      'registrationDate',
      'registrationTime',
      'recordStatus',
      'cardStatus',
      'cardVersion',
      'primaryEnrollmentSource',
      'correctionStatus'
    ];
    const res = await opsDownloadFile('/v7/members/export', {
      token,
      body: {
        format: exportFormat,
        search: appliedSearch,
        wardId: lockedWardId || undefined,
        filterTree: serializeFilterTreeForApi(appliedFilterTree),
        columns: exportCols,
        purpose: exportPurpose.trim() || 'Operational membership register export'
      },
      fallbackFilename: `bva-members.${exportFormat}`
    });
    setExporting(false);
    if (res.ok) {
      setExportMsg(`Export downloaded (${res.exportId || 'audited'}).`);
      setExportOpen(false);
    } else {
      setExportMsg(res.message || 'Export failed.');
    }
  };

  const handleSaveQuickMobile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickMobileRow) return;
    const digits = quickMobileInput.replace(/\D+/g, '');
    if (digits.length !== 10 || !/^[6-9]/.test(digits)) {
      setQuickMobileError('Enter a valid 10-digit Indian mobile number.');
      return;
    }
    setQuickMobileBusy(true);
    setQuickMobileError(null);
    const res = await opsFetch(`/v7/members/${encodeURIComponent(quickMobileRow.membershipCode)}/edit`, {
      method: 'PATCH',
      token,
      body: {
        mobileNumber: digits,
        reason: 'Updated full 10-digit mobile number for legacy membership record'
      }
    });
    setQuickMobileBusy(false);
    if (!res.ok) {
      setQuickMobileError(res.message || 'Unable to save mobile number.');
      return;
    }
    setQuickMobileRow(null);
    setQuickMobileInput('');
    void runQuery();
  };

  const activeFilterCount = countFilterConditions(appliedFilterTree);

  return (
    <div className="space-y-4">
      {/* Toolbar Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-[#10285D]">
              {lockedWardLabel
                ? `${lockedWardLabel} — ${tr('Member Records', 'सदस्य नोंदी')}`
                : tr('Master Membership Directory', 'मुख्य सदस्य नोंदवही')}
            </h2>
            <p className="text-xs text-slate-500 tabular-nums">
              {data
                ? `${data.total.toLocaleString('en-IN')} matching records · Filter: ${data.filterSummary}`
                : tr('Loading records...', 'नोंदी लोड होत आहेत...')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setFilterOpen((o) => !o)}
              className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border text-xs font-bold cursor-pointer ${
                activeFilterCount > 0 || filterOpen
                  ? 'border-[#073997] bg-[#073997]/5 text-[#073997]'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              {tr('Filters', 'फिल्टर')}
              {activeFilterCount > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-[#073997] text-white text-[10px] font-extrabold tabular-nums">
                  {activeFilterCount}
                </span>
              )}
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setColumnsMenuOpen((o) => !o)}
                className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
              >
                <Columns className="w-3.5 h-3.5" />
                {tr('Columns', 'स्तंभ')}
              </button>
              {columnsMenuOpen && (
                <div className="absolute right-0 mt-1.5 w-52 bg-white border border-slate-200 rounded-xl shadow-xl p-2 z-30 space-y-1">
                  {ALL_TABLE_COLUMNS.map((c) => (
                    <label
                      key={c.key}
                      className="flex items-center gap-2 px-2 py-1 rounded hover:bg-slate-50 text-xs font-medium cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={visibleColumns.includes(c.key)}
                        onChange={() => toggleColumn(c.key)}
                      />
                      <span>{c.label}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>

            {canExport && (
              <button
                type="button"
                onClick={() => setExportOpen((o) => !o)}
                className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-[#10285D] hover:bg-[#073997] text-xs font-bold text-white cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                {tr('Export', 'निर्यात')}
              </button>
            )}
          </div>
        </div>

        {/* Search & Page Size Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setAppliedSearch(search.trim());
            setPage(1);
          }}
          className="flex flex-wrap items-center gap-2.5"
        >
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={tr(
                'Search by Membership ID (BVA-...), Mobile Number, Full Name, Blood Group (e.g. O+), Locality, Town, or PIN...',
                'सदस्यत्व क्रमांक, मोबाईल क्रमांक, नाव, रक्तगट (उदा. O+), परिसर किंवा पिन कोड शोधा...'
              )}
              className="w-full min-h-[44px] sm:min-h-[38px] pl-9 pr-3 rounded-xl sm:rounded-lg border border-slate-300 text-base sm:text-xs bg-white"
            />
          </div>
          <button
            type="submit"
            className="min-h-[44px] sm:min-h-[38px] px-4 rounded-xl sm:rounded-lg bg-[#073997] hover:bg-[#10285D] text-xs font-bold text-white cursor-pointer"
          >
            {tr('Search', 'शोधा')}
          </button>
          {appliedSearch && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setAppliedSearch('');
                setPage(1);
              }}
              className="min-h-[44px] sm:min-h-[38px] px-3 rounded-xl sm:rounded-lg border border-slate-300 text-xs font-semibold text-slate-600 cursor-pointer"
            >
              Reset
            </button>
          )}
          <select
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setPage(1);
            }}
            className="min-h-[44px] sm:min-h-[38px] px-3 rounded-xl sm:rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 bg-white"
          >
            <option value={15}>15 / page</option>
            <option value={25}>25 / page</option>
            <option value={50}>50 / page</option>
            <option value={100}>100 / page</option>
          </select>
        </form>

        {/* Audited Export Bar */}
        {exportOpen && canExport && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 flex flex-wrap items-center gap-2.5 text-xs">
            <SlidersHorizontal className="w-4 h-4 text-[#073997]" />
            <span className="font-bold text-[#10285D]">Audited Operational Export:</span>
            <select
              value={exportFormat}
              onChange={(e) => setExportFormat(e.target.value as 'xlsx' | 'csv')}
              className="min-h-[42px] sm:min-h-[34px] px-2.5 rounded-lg border border-slate-300 bg-white font-semibold"
            >
              <option value="xlsx">Excel Workbook (.xlsx)</option>
              <option value="csv">UTF-8 CSV (.csv)</option>
            </select>
            <input
              type="text"
              value={exportPurpose}
              onChange={(e) => setExportPurpose(e.target.value)}
              placeholder="Purpose (logged in export audit trail)..."
              className="min-h-[42px] sm:min-h-[34px] flex-1 min-w-[200px] px-3 rounded-lg border border-slate-300 bg-white text-base sm:text-xs"
            />
            <button
              type="button"
              disabled={exporting}
              onClick={() => void handleExport()}
              className="min-h-[42px] sm:min-h-[34px] px-4 rounded-lg bg-[#073997] text-white font-bold disabled:opacity-50 cursor-pointer"
            >
              {exporting ? 'Generating...' : `Download ${exportFormat.toUpperCase()}`}
            </button>
          </div>
        )}

        {exportMsg && (
          <p className="text-xs font-semibold text-emerald-700">{exportMsg}</p>
        )}
      </div>

      {/* Multi-Condition Operational Filter Builder */}
      {filterOpen && (
        <OpsFilterBuilder
          token={token}
          lang={lang}
          mode="operational"
          scope={lockedWardId ? 'ward' : 'members'}
          value={filterTree}
          onChange={setFilterTree}
          activeColumns={visibleColumns}
          onRestoreColumns={(cols) => setVisibleColumns(cols)}
          errorMessage={error}
          onApply={() => {
            setAppliedFilterTree(filterTree);
            setPage(1);
          }}
          onClear={() => {
            const empty = createEmptyFilterGroup();
            setFilterTree(empty);
            setAppliedFilterTree(empty);
            setPage(1);
          }}
        />
      )}

      {/* Responsive Records Directory: Touch Cards on Mobile (< md) + Full Spreadsheet Table on Tablet/Desktop (>= md) */}
      <div className="bg-white border border-slate-200 rounded-2xl md:rounded-xl overflow-hidden">
        {error && !filterOpen && (
          <div className="p-4 text-xs font-semibold text-rose-700 bg-rose-50 border-b border-rose-200">
            {error}
          </div>
        )}

        {/* MOBILE CARD LIST (< md) — Zero Horizontal Squeezing, Full Tap-to-Open Member Drawer */}
        <div className="md:hidden divide-y divide-slate-100" data-testid="ops-mobile-member-cards">
          {loading ? (
            <div className="px-4 py-10 text-center text-sm text-slate-500">
              Loading membership directory...
            </div>
          ) : !data || data.items.length === 0 ? (
            <div className="px-4 py-10 text-center text-sm text-slate-500">
              No membership records match your active search or filters.
            </div>
          ) : (
            data.items.map((row) => (
              <button
                key={row.membershipCode}
                type="button"
                onClick={() => setSelectedCode(row.membershipCode)}
                className="w-full p-4 text-left flex items-start gap-3.5 hover:bg-blue-50/40 active:bg-blue-50/70 transition-colors cursor-pointer"
              >
                <img
                  src={row.photoUrl}
                  alt={row.fullName}
                  className="w-12 h-14 object-cover rounded-lg border border-slate-200 bg-slate-100 shrink-0"
                  loading="lazy"
                />
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-extrabold text-[#15243A] leading-snug truncate">
                      {row.fullName}
                    </p>
                    <span
                      className={`inline-block px-2 py-0.5 rounded text-[10px] font-extrabold uppercase shrink-0 ${
                        row.recordStatus === 'active'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : row.recordStatus === 'revoked'
                          ? 'bg-rose-50 text-rose-700 border border-rose-200'
                          : 'bg-amber-50 text-amber-800 border border-amber-200'
                      }`}
                    >
                      {row.recordStatus}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs">
                    <span className="font-mono font-extrabold text-[#073997]">
                      {row.membershipCode}
                    </span>
                    {row.bloodGroup && (
                      <span className="px-1.5 py-0.5 rounded bg-rose-50 border border-rose-200 font-mono text-[10px] font-extrabold text-rose-700">
                        {row.bloodGroup}
                      </span>
                    )}
                    <span className="font-bold text-slate-600 tabular-nums">
                      {row.wardNumber !== null ? `Ward ${String(row.wardNumber).padStart(2, '0')}` : 'Ward —'}
                    </span>
                    <span className="font-mono font-semibold text-[#15243A] tabular-nums">
                      {row.mobileNumber || row.mobileMasked}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 truncate">
                    {row.locality}
                    {row.pinCode ? ` · ${row.pinCode}` : ''}
                  </p>
                </div>
              </button>
            ))
          )}
        </div>

        {/* DESKTOP & TABLET SPREADSHEET TABLE (>= md) */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold uppercase tracking-wide text-slate-600">
              <tr>
                {ALL_TABLE_COLUMNS.filter((c) => visibleColumns.includes(c.key)).map((col) => (
                  <th
                    key={col.key}
                    onClick={() => handleSort(col.sortKey)}
                    className={`px-3 py-2.5 text-left whitespace-nowrap ${
                      col.sortKey ? 'cursor-pointer hover:text-[#073997] select-none' : ''
                    }`}
                  >
                    <span className="inline-flex items-center gap-1">
                      {col.label}
                      {col.sortKey && sortBy === col.sortKey && (
                        sortDir === 'asc' ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />
                      )}
                    </span>
                  </th>
                ))}
                <th className="px-3 py-2.5 text-right whitespace-nowrap">Profile</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={visibleColumns.length + 1} className="px-4 py-10 text-center text-slate-500">
                    Loading membership directory...
                  </td>
                </tr>
              ) : !data || data.items.length === 0 ? (
                <tr>
                  <td colSpan={visibleColumns.length + 1} className="px-4 py-10 text-center text-slate-500">
                    No membership records match your active search or filters.
                  </td>
                </tr>
              ) : (
                data.items.map((row) => (
                  <tr
                    key={row.membershipCode}
                    onClick={() => setSelectedCode(row.membershipCode)}
                    className="hover:bg-blue-50/40 cursor-pointer transition-colors"
                  >
                    {visibleColumns.includes('photo') && (
                      <td className="px-3 py-2">
                        <img
                          src={row.photoUrl}
                          alt={row.fullName}
                          className="w-8 h-9 object-cover rounded border border-slate-200 bg-slate-100"
                          loading="lazy"
                        />
                      </td>
                    )}
                    {visibleColumns.includes('membershipCode') && (
                      <td className="px-3 py-2 font-mono font-extrabold text-[#073997] whitespace-nowrap">
                        {row.membershipCode}
                      </td>
                    )}
                    {visibleColumns.includes('fullName') && (
                      <td className="px-3 py-2 font-bold text-[#15243A] max-w-[200px] truncate">
                        {row.fullName}
                      </td>
                    )}
                    {visibleColumns.includes('mobileMasked') && (
                      <td
                        data-testid={`ops-row-mobile-${row.membershipCode}`}
                        className="px-3 py-2 font-mono font-semibold text-[#15243A] whitespace-nowrap tabular-nums"
                      >
                        <div className="inline-flex items-center gap-1.5">
                          <span>{row.mobileNumber || row.mobileMasked}</span>
                          {!row.mobileNumber && canSeePii && canEditDetails && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setQuickMobileRow({
                                  membershipCode: row.membershipCode,
                                  fullName: row.fullName,
                                  mobileMasked: row.mobileMasked
                                });
                                setQuickMobileInput('');
                                setQuickMobileError(null);
                              }}
                              className="px-1.5 py-0.5 rounded border border-blue-200 bg-blue-50 hover:bg-blue-100 text-[10px] font-sans font-bold text-[#073997] cursor-pointer"
                            >
                              Set full
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                    {visibleColumns.includes('bloodGroup') && (
                      <td
                        data-testid={`ops-row-bloodgroup-${row.membershipCode}`}
                        className="px-3 py-2 whitespace-nowrap"
                      >
                        {row.bloodGroup ? (
                          <span className="inline-block px-2 py-0.5 rounded bg-rose-50 border border-rose-200 font-mono text-[11px] font-extrabold text-rose-700">
                            {row.bloodGroup}
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                    )}
                    {visibleColumns.includes('ward') && (
                      <td className="px-3 py-2 whitespace-nowrap tabular-nums text-slate-700">
                        {row.wardNumber !== null ? `W${String(row.wardNumber).padStart(2, '0')}` : '—'}
                      </td>
                    )}
                    {visibleColumns.includes('locality') && (
                      <td className="px-3 py-2 text-slate-700 max-w-[180px] truncate">
                        {row.locality}
                      </td>
                    )}
                    {visibleColumns.includes('pinCode') && (
                      <td className="px-3 py-2 font-mono text-slate-600 whitespace-nowrap">
                        {row.pinCode || '—'}
                      </td>
                    )}
                    {visibleColumns.includes('cardLanguage') && (
                      <td className="px-3 py-2 uppercase font-semibold text-slate-600">
                        {row.cardLanguage}
                      </td>
                    )}
                    {visibleColumns.includes('issuedAt') && (
                      <td className="px-3 py-2 tabular-nums text-slate-600 whitespace-nowrap">
                        {formatIsoDateTime(row.issuedAt)}
                      </td>
                    )}
                    {visibleColumns.includes('recordStatus') && (
                      <td className="px-3 py-2 whitespace-nowrap">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-[10px] font-extrabold uppercase ${
                            row.recordStatus === 'active'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : row.recordStatus === 'revoked'
                              ? 'bg-rose-50 text-rose-700 border border-rose-200'
                              : 'bg-amber-50 text-amber-800 border border-amber-200'
                          }`}
                        >
                          {row.recordStatus}
                        </span>
                      </td>
                    )}
                    {visibleColumns.includes('cardStatus') && (
                      <td className="px-3 py-2 whitespace-nowrap text-slate-700 tabular-nums">
                        {row.cardStatus} · v{row.cardVersion}
                      </td>
                    )}
                    {visibleColumns.includes('primaryEnrollmentSource') && (
                      <td className="px-3 py-2 text-slate-600 whitespace-nowrap">
                        {row.primaryEnrollmentSource}
                      </td>
                    )}
                    {visibleColumns.includes('correctionStatus') && (
                      <td className="px-3 py-2 text-slate-600 whitespace-nowrap">
                        {row.correctionStatus}
                      </td>
                    )}
                    <td className="px-3 py-2 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedCode(row.membershipCode);
                        }}
                        className="px-2.5 py-1 rounded-md border border-slate-300 bg-white hover:border-[#073997] hover:text-[#073997] text-[11px] font-bold cursor-pointer"
                      >
                        Open
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        {data && (
          <div className="px-4 py-3 border-t border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2.5 text-xs">
            <span className="text-slate-600 tabular-nums">
              Page <strong>{data.page}</strong> of <strong>{data.totalPages}</strong> · Total{' '}
              <strong>{data.total.toLocaleString('en-IN')}</strong> records
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 min-h-[42px] sm:min-h-[34px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white disabled:opacity-40 font-bold cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                Prev
              </button>
              <button
                type="button"
                disabled={page >= data.totalPages}
                onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
                className="inline-flex items-center gap-1 min-h-[42px] sm:min-h-[34px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white disabled:opacity-40 font-bold cursor-pointer"
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Quick Legacy Mobile Number Modal */}
      {quickMobileRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={(e) => void handleSaveQuickMobile(e)}
            className="bg-white border border-slate-200 rounded-xl max-w-sm w-full p-5 space-y-3 text-xs shadow-xl"
          >
            <div>
              <h3 className="text-sm font-extrabold text-[#10285D]">
                Set Full 10-Digit Mobile Number
              </h3>
              <p className="text-slate-600 mt-1">
                <strong>{quickMobileRow.fullName}</strong> ({quickMobileRow.membershipCode}) · Last 4 on record:{' '}
                <span className="font-mono font-bold">{quickMobileRow.mobileMasked}</span>
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                Older records created before encrypted mobile storage only retained a one-way hash and the last 4 digits. Saving the 10-digit number here stores it securely and displays it across all admin views.
              </p>
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">10-Digit Mobile Number</label>
              <input
                type="tel"
                inputMode="numeric"
                maxLength={10}
                autoFocus
                required
                value={quickMobileInput}
                onChange={(e) => setQuickMobileInput(e.target.value.replace(/\D+/g, '').slice(0, 10))}
                placeholder="98XXXXXXXX"
                className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono text-sm focus:border-[#073997] focus:outline-none"
              />
            </div>
            {quickMobileError && (
              <p className="text-rose-700 font-semibold">{quickMobileError}</p>
            )}
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setQuickMobileRow(null)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 font-bold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={quickMobileBusy || quickMobileInput.length !== 10}
                className="px-3.5 py-1.5 rounded-lg bg-[#073997] hover:bg-[#10285D] text-white font-bold disabled:opacity-50 cursor-pointer"
              >
                {quickMobileBusy ? 'Saving...' : 'Save Mobile Number'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Member Profile Drawer — Preserves table search, filters & page on close! */}
      {selectedCode && (
        <OpsMemberProfileDrawer
          membershipCode={selectedCode}
          token={token}
          staff={staff}
          lang={lang}
          onClose={() => setSelectedCode(null)}
          onMemberUpdated={() => void runQuery()}
        />
      )}
    </div>
  );
};
