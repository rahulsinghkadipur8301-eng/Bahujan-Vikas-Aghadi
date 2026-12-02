import React, { useEffect, useState } from 'react';
import { FileSpreadsheet, QrCode, RefreshCw, Search } from 'lucide-react';
import { OpsLang, opsFetch } from './opsApi';

interface QrHistoryResponse {
  summary: {
    total: number;
    validCount: number;
    invalidOrRevoked: number;
    publicScans: number;
    eventScans: number;
  };
  verifications: Array<{
    id: number;
    membershipCode: string;
    verificationResult: string;
    verificationSource: string;
    staffEmail: string | null;
    eventId: string | null;
    verifiedAtIst: string;
  }>;
}

interface ExportAuditResponse {
  exports: Array<{
    exportId: string;
    exportCategory: string;
    format: string;
    reportTitle: string;
    recordCount: number;
    purpose: string;
    staffEmail: string;
    staffRole: string;
    createdAtIst: string;
  }>;
}

export const OpsQrHistoryPanel: React.FC<{ token: string; lang: OpsLang }> = ({ token, lang }) => {
  const tr = (en: string, mr: string) => (lang === 'mr' ? mr : en);
  const [data, setData] = useState<QrHistoryResponse | null>(null);
  const [codeFilter, setCodeFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const qs = new URLSearchParams();
    if (codeFilter.trim()) qs.set('code', codeFilter.trim());
    if (sourceFilter) qs.set('source', sourceFilter);
    const res = await opsFetch<QrHistoryResponse>(
      `/v7/qr/verifications${qs.toString() ? `?${qs.toString()}` : ''}`,
      { token }
    );
    setLoading(false);
    if (res.ok && res.data) setData(res.data);
  };

  useEffect(() => {
    void load();
  }, [token]);

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-extrabold text-[#10285D] flex items-center gap-2">
            <QrCode className="w-4 h-4 text-[#073997]" />
            {tr('QR Verification & Inspection Log', 'QR पडताळणी व तपासणी इतिहास')}
          </h2>
          <p className="text-xs text-slate-500">
            Tracks public verification lookups and event check-in verifications without collecting private location or PII.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void load();
          }}
          className="flex flex-wrap items-center gap-2"
        >
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={codeFilter}
              onChange={(e) => setCodeFilter(e.target.value.toUpperCase())}
              placeholder="Filter BVA code..."
              className="h-8 pl-8 pr-2.5 rounded-lg border border-slate-300 text-xs font-mono w-40"
            />
          </div>
          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            className="h-8 px-2 rounded-lg border border-slate-300 text-xs bg-white"
          >
            <option value="">All Sources</option>
            <option value="public_qr">Public QR</option>
            <option value="event_checkin">Event Check-In</option>
            <option value="ops_inspection">Ops Inspection</option>
          </select>
          <button
            type="submit"
            className="h-8 px-3 rounded-lg bg-[#073997] text-white text-xs font-bold cursor-pointer"
          >
            Apply
          </button>
        </form>
      </div>

      {data && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            { label: 'Total Scans', val: data.summary.total, tone: 'text-[#10285D]' },
            { label: 'Valid', val: data.summary.validCount, tone: 'text-emerald-700' },
            { label: 'Invalid / Revoked', val: data.summary.invalidOrRevoked, tone: 'text-rose-700' },
            { label: 'Public QR Lookups', val: data.summary.publicScans, tone: 'text-[#073997]' },
            { label: 'Event Check-Ins', val: data.summary.eventScans, tone: 'text-slate-800' }
          ].map((k) => (
            <div key={k.label} className="bg-white border border-slate-200 rounded-xl p-3.5">
              <p className="text-[11px] font-bold text-slate-500">{k.label}</p>
              <p className={`text-2xl font-extrabold tabular-nums mt-1 ${k.tone}`}>{k.val}</p>
            </div>
          ))}
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 text-left">
              <tr>
                <th className="px-3 py-2.5">Membership Code</th>
                <th className="px-3 py-2.5">Result</th>
                <th className="px-3 py-2.5">Source</th>
                <th className="px-3 py-2.5">Event / Staff</th>
                <th className="px-3 py-2.5">Timestamp (IST)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-500">Loading QR log...</td>
                </tr>
              ) : !data || data.verifications.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-500">No QR verification events logged yet.</td>
                </tr>
              ) : (
                data.verifications.map((v) => (
                  <tr key={v.id}>
                    <td className="px-3 py-2 font-mono font-bold text-[#073997]">{v.membershipCode}</td>
                    <td className="px-3 py-2 font-bold uppercase text-[11px]">
                      <span
                        className={`px-2 py-0.5 rounded ${
                          v.verificationResult === 'valid'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {v.verificationResult}
                      </span>
                    </td>
                    <td className="px-3 py-2 font-mono text-[11px] text-slate-700">{v.verificationSource}</td>
                    <td className="px-3 py-2 text-slate-600">{v.eventId || v.staffEmail || 'Public Verification'}</td>
                    <td className="px-3 py-2 tabular-nums text-slate-600">{v.verifiedAtIst}</td>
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

export const OpsExportAuditPanel: React.FC<{ token: string; lang: OpsLang }> = ({ token, lang }) => {
  const tr = (en: string, mr: string) => (lang === 'mr' ? mr : en);
  const [exportsList, setExportsList] = useState<ExportAuditResponse['exports']>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const res = await opsFetch<ExportAuditResponse>('/v7/exports/audit', { token });
    setLoading(false);
    if (res.ok && res.data?.exports) setExportsList(res.data.exports);
  };

  useEffect(() => {
    void load();
  }, [token]);

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-extrabold text-[#10285D] flex items-center gap-2">
            <FileSpreadsheet className="w-4 h-4 text-[#073997]" />
            {tr('Reports & Export Audit History', 'अहवाल आणि निर्यात ऑडिट इतिहास')}
          </h2>
          <p className="text-xs text-slate-500">
            Immutable log of every Excel, CSV, and PDF report downloaded across Member Registers, Wards, Demographics, and Events.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-slate-300 bg-white text-xs font-bold text-[#10285D] cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 text-left">
              <tr>
                <th className="px-3 py-2.5">Export ID</th>
                <th className="px-3 py-2.5">Category</th>
                <th className="px-3 py-2.5">Format</th>
                <th className="px-3 py-2.5">Report Title</th>
                <th className="px-3 py-2.5 text-right">Rows</th>
                <th className="px-3 py-2.5">Requested By</th>
                <th className="px-3 py-2.5">Purpose</th>
                <th className="px-3 py-2.5">Timestamp (IST)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-500">Loading export audit logs...</td>
                </tr>
              ) : exportsList.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-500">
                    No exports recorded yet. Download a report from Member Directory, Ward Directory, Demographics, or Events.
                  </td>
                </tr>
              ) : (
                exportsList.map((e) => (
                  <tr key={e.exportId}>
                    <td className="px-3 py-2 font-mono font-bold text-[#073997]">{e.exportId}</td>
                    <td className="px-3 py-2 font-mono text-[11px]">{e.exportCategory}</td>
                    <td className="px-3 py-2 uppercase font-extrabold">{e.format}</td>
                    <td className="px-3 py-2 font-semibold text-[#15243A] max-w-[220px] truncate">{e.reportTitle}</td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums">{e.recordCount}</td>
                    <td className="px-3 py-2 text-slate-700">{e.staffEmail}</td>
                    <td className="px-3 py-2 text-slate-600 max-w-[200px] truncate">{e.purpose || '—'}</td>
                    <td className="px-3 py-2 tabular-nums text-slate-600 whitespace-nowrap">{e.createdAtIst}</td>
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
