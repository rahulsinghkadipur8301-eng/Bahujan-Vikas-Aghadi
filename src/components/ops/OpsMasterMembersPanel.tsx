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
  mobileMasked: string;
  dateOfBirth: string;
  age: number | null;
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
  { key: 'ward', label: 'Ward', sortKey: 'wardNumber', defaultOn: true },
  { key: 'locality', label: 'Locality', sortKey: 'locality', defaultOn: true },
  { key: 'mobileMasked', label: 'Mobile', defaultOn: false },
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
    const exportCols = [
      'membershipCode',
      'fullName',
      'mobileMasked',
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
          className="flex flex-wrap items-center gap-2"
        >
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={tr(
                'Search by Membership ID (BVA-...), Full Name, Locality, Town, PIN, or Mobile last 4...',
                'सदस्यत्व क्रमांक, नाव, परिसर, पिन कोड किंवा मोबाईल शेवटचे ४ अंक शोधा...'
              )}
              className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-300 text-xs bg-white"
            />
          </div>
          <button
            type="submit"
            className="h-9 px-4 rounded-lg bg-[#073997] hover:bg-[#10285D] text-xs font-bold text-white cursor-pointer"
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
              className="h-9 px-3 rounded-lg border border-slate-300 text-xs font-semibold text-slate-600 cursor-pointer"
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
            className="h-9 px-2.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 bg-white"
          >
            <option value={15}>15 / page</option>
            <option value={25}>25 / page</option>
            <option value={50}>50 / page</option>
            <option value={100}>100 / page</option>
          </select>
        </form>

        {/* Audited Export Bar */}
        {exportOpen && canExport && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 flex flex-wrap items-center gap-2 text-xs">
            <SlidersHorizontal className="w-4 h-4 text-[#073997]" />
            <span className="font-bold text-[#10285D]">Audited Operational Export:</span>
            <select
              value={exportFormat}
              onChange={(e) => setExportFormat(e.target.value as 'xlsx' | 'csv')}
              className="h-8 px-2 rounded-md border border-slate-300 bg-white font-semibold"
            >
              <option value="xlsx">Excel Workbook (.xlsx)</option>
              <option value="csv">UTF-8 CSV (.csv)</option>
            </select>
            <input
              type="text"
              value={exportPurpose}
              onChange={(e) => setExportPurpose(e.target.value)}
              placeholder="Purpose (logged in export audit trail)..."
              className="h-8 flex-1 min-w-[200px] px-2.5 rounded-md border border-slate-300 bg-white"
            />
            <button
              type="button"
              disabled={exporting}
              onClick={() => void handleExport()}
              className="h-8 px-3.5 rounded-md bg-[#073997] text-white font-bold disabled:opacity-50 cursor-pointer"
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

      {/* Spreadsheet-Style Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {error && !filterOpen && (
          <div className="p-4 text-xs font-semibold text-rose-700 bg-rose-50 border-b border-rose-200">
            {error}
          </div>
        )}

        <div className="overflow-x-auto">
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
                    {visibleColumns.includes('mobileMasked') && (
                      <td className="px-3 py-2 font-mono text-slate-600 whitespace-nowrap">
                        {row.mobileMasked}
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
          <div className="px-4 py-3 border-t border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-slate-600 tabular-nums">
              Page <strong>{data.page}</strong> of <strong>{data.totalPages}</strong> · Total{' '}
              <strong>{data.total.toLocaleString('en-IN')}</strong> records
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white disabled:opacity-40 font-bold cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Prev
              </button>
              <button
                type="button"
                disabled={page >= data.totalPages}
                onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white disabled:opacity-40 font-bold cursor-pointer"
              >
                Next
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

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
