import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  MapPin,
  Plus,
  RefreshCw,
  Shield,
  UserCheck
} from 'lucide-react';
import { OpsLang, StaffProfile, formatIsoDateTime, opsFetch } from './opsApi';

interface WardRow {
  wardId: string;
  jurisdiction: string;
  wardNumber: number;
  wardNameEn: string;
  wardNameMr: string;
  wardNameHi: string;
  assemblyConstituency: string;
  boundaryVersion: string;
  effectiveDate: string;
  sourceDocument: string;
  verificationStatus: string;
  memberCountDisplay: string;
  suppressed: boolean;
  directDisplay: string;
  repDisplay: string;
  memberReferralDisplay: string;
  namedReferralDisplay?: string;
}

interface WardsResponse {
  privacyThreshold: number;
  unconfirmedResidentialWardCount: number;
  locationHierarchySummary?: {
    jurisdictions: number;
    towns: number;
    localities: number;
    aliases: number;
  };
  wards: WardRow[];
  recentCorrections: Array<{
    id: number;
    membershipCode: string;
    previousWardNumber: number | null;
    newWardNumber: number;
    reason: string;
    staffEmail: string;
    correctedAt: string;
  }>;
}

export const OpsWardsPanel: React.FC<{
  token: string;
  staff: StaffProfile;
  lang: OpsLang;
}> = ({ token, staff, lang }) => {
  const [data, setData] = useState<WardsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [wardNumber, setWardNumber] = useState('');
  const [wardNameEn, setWardNameEn] = useState('');
  const [wardNameMr, setWardNameMr] = useState('');
  const [constituency, setConstituency] = useState('133-Vasai');
  const [boundaryVersion, setBoundaryVersion] = useState('VVCMC-2026-v1');

  const canManage = staff.permissions.includes('wards:manage');
  const tr = (en: string, mr: string) => (lang === 'mr' ? mr : en);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    const res = await opsFetch<WardsResponse>('/wards', { token });
    setLoading(false);
    if (!res.ok || !res.data) {
      setError(res.message || 'Unable to load ward directory.');
      return;
    }
    setData(res.data);
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSaveWard = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    const res = await opsFetch<{ ok: boolean; wardId: string }>('/wards', {
      method: 'POST',
      token,
      body: {
        wardNumber: Number(wardNumber),
        wardNameEn,
        wardNameMr: wardNameMr || wardNameEn,
        wardNameHi: wardNameMr || wardNameEn,
        assemblyConstituency: constituency,
        boundaryVersion
      }
    });
    if (!res.ok) {
      setError(res.message || 'Could not save ward.');
      return;
    }
    setShowForm(false);
    setWardNumber('');
    setWardNameEn('');
    setWardNameMr('');
    setFeedback(tr('Official ward directory entry saved.', 'अधिकृत प्रभाग नोंद जतन झाली.'));
    await load();
  };

  return (
    <div className="space-y-5" data-testid="ops-wards-panel">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-[#10285D] font-marathi">
            {tr('Ward Directory Management', 'प्रभाग निर्देशिका व्यवस्थापन')}
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            {tr(
              `Official VVCMC municipal ward reference data with aggregate counts. Counts under ${data?.privacyThreshold ?? 5} are suppressed to protect resident privacy.`,
              `अधिकृत VVCMC प्रभाग निर्देशिका व एकत्रित आकडेवारी. गोपनीयतेसाठी ५ पेक्षा कमी आकडेवारी लपवली जाते.`
            )}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {canManage && (
            <button
              type="button"
              onClick={() => setShowForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#073997] hover:bg-[#10285D] text-white text-xs font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{tr('Add / Update Ward', 'प्रभाग जोडा / अद्ययावत करा')}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => void load()}
            className="p-2 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
            aria-label="Refresh wards"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {error && <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-semibold text-rose-800">{error}</div>}
      {feedback && <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs font-semibold text-emerald-800">{feedback}</div>}

      {showForm && canManage && (
        <form onSubmit={handleSaveWard} className="rounded-xl bg-white border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <input
            type="number"
            required
            min={1}
            max={999}
            value={wardNumber}
            onChange={(e) => setWardNumber(e.target.value)}
            placeholder="Ward No. (e.g. 29)"
            className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
          />
          <input
            type="text"
            required
            value={wardNameEn}
            onChange={(e) => setWardNameEn(e.target.value)}
            placeholder="Official Ward Name (EN)"
            className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
          />
          <input
            type="text"
            value={wardNameMr}
            onChange={(e) => setWardNameMr(e.target.value)}
            placeholder="प्रभाग नाव (मराठी)"
            className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
          />
          <input
            type="text"
            value={constituency}
            onChange={(e) => setConstituency(e.target.value)}
            placeholder="Assembly Constituency"
            className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
          />
          <div className="flex gap-2">
            <input
              type="text"
              value={boundaryVersion}
              onChange={(e) => setBoundaryVersion(e.target.value)}
              placeholder="Boundary Version"
              className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-slate-300 text-xs"
            />
            <button type="submit" className="px-3.5 py-2 rounded-lg bg-[#073997] text-white text-xs font-bold cursor-pointer">
              {tr('Save', 'जतन')}
            </button>
          </div>
        </form>
      )}

      {data && (
        <>
          <div className="rounded-xl bg-white border border-slate-200 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-2 font-bold text-[#10285D]">
                <MapPin className="w-4 h-4 text-[#073997]" />
                {data.wards.length} {tr('Official VVCMC Wards', 'अधिकृत VVCMC प्रभाग')}
              </span>
              {data.locationHierarchySummary && (
                <span className="text-[11px] text-slate-500">
                  {data.locationHierarchySummary.towns} {tr('Stations/Towns', 'स्थानके')} ·{' '}
                  {data.locationHierarchySummary.localities} {tr('Localities', 'परिसर')} ·{' '}
                  {data.locationHierarchySummary.aliases} {tr('Search Aliases', 'पर्यायी नावे')}
                </span>
              )}
            </div>
            <span className="text-slate-600">
              {tr('Members with Unconfirmed Residential Ward', 'असत्यापित निवासी प्रभाग सदस्य')}:{' '}
              <strong className="text-[#10285D]">{data.unconfirmedResidentialWardCount}</strong>
            </span>
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block rounded-xl bg-white border border-slate-200 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F7F9FC] border-b border-slate-200 text-slate-600 uppercase text-[10.5px]">
                <tr>
                  <th className="px-4 py-3 font-bold">Ward</th>
                  <th className="px-4 py-3 font-bold">Official Locality / Area</th>
                  <th className="px-4 py-3 font-bold">Boundary</th>
                  <th className="px-4 py-3 font-bold text-right">Total</th>
                  <th className="px-4 py-3 font-bold text-right">Direct</th>
                  <th className="px-4 py-3 font-bold text-right">Rep</th>
                  <th className="px-4 py-3 font-bold text-right">Member Ref</th>
                  <th className="px-4 py-3 font-bold text-right">Named Ref</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.wards.map((w) => (
                  <tr key={w.wardId} className="hover:bg-[#F7F9FC]/70">
                    <td className="px-4 py-2.5 font-mono font-bold text-[#10285D]">
                      W{String(w.wardNumber).padStart(2, '0')}
                    </td>
                    <td className="px-4 py-2.5">
                      <p className="font-bold text-[#15243A] font-marathi">
                        {lang === 'mr' ? w.wardNameMr : w.wardNameEn}
                      </p>
                      <p className="text-[11px] text-slate-500">{w.assemblyConstituency}</p>
                    </td>
                    <td className="px-4 py-2.5 font-mono text-[11px] text-slate-600">
                      {w.boundaryVersion}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono font-bold text-[#10285D]">
                      {w.memberCountDisplay}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-slate-600">{w.directDisplay}</td>
                    <td className="px-4 py-2.5 text-right font-mono text-slate-600">{w.repDisplay}</td>
                    <td className="px-4 py-2.5 text-right font-mono text-slate-600">
                      {w.memberReferralDisplay}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-slate-600">
                      {w.namedReferralDisplay ?? '0'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Stacked Cards */}
          <div className="md:hidden space-y-2.5">
            {data.wards.map((w) => (
              <div key={w.wardId} className="rounded-xl bg-white border border-slate-200 p-3.5 space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-[#073997]">Ward {w.wardNumber}</span>
                  <span className="font-mono font-bold text-[#10285D]">{w.memberCountDisplay}</span>
                </div>
                <p className="font-bold text-[#15243A] font-marathi">
                  {lang === 'mr' ? w.wardNameMr : w.wardNameEn}
                </p>
                <p className="text-[11px] text-slate-500">
                  Direct: {w.directDisplay} · Rep: {w.repDisplay} · Member: {w.memberReferralDisplay} · Named: {w.namedReferralDisplay ?? '0'}
                </p>
              </div>
            ))}
          </div>

          {data.recentCorrections.length > 0 && (
            <div className="rounded-xl bg-white border border-slate-200 p-4 space-y-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                {tr('Recent Audited Ward Corrections', 'अलीकडील प्रभाग दुरुस्ती नोंदी')}
              </h3>
              <div className="space-y-1.5 text-xs">
                {data.recentCorrections.map((c) => (
                  <div key={c.id} className="flex flex-wrap justify-between gap-2 py-1.5 border-b border-slate-100 last:border-0">
                    <span>
                      <strong className="font-mono text-[#073997]">{c.membershipCode}</strong>: Ward{' '}
                      {c.previousWardNumber ?? 'Unconfirmed'} → Ward {c.newWardNumber} ({c.reason})
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {c.staffEmail} · {formatIsoDateTime(c.correctedAt)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

interface RepresentativeRow {
  repId: string;
  fullName: string;
  roleType: string;
  officeTitle: string;
  jurisdiction: string;
  assignedWardId: string;
  assignedWardNumber: number;
  termStart: string;
  termEnd: string | null;
  referralCode: string;
  referralCodeStatus: string;
  historicalAttributedMembers: number;
}

export const OpsRepresentativesPanel: React.FC<{
  token: string;
  staff: StaffProfile;
  lang: OpsLang;
}> = ({ token, staff, lang }) => {
  const [reps, setReps] = useState<RepresentativeRow[]>([]);
  const [wards, setWards] = useState<Array<{ wardId: string; wardNumber: number; wardNameEn: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [fullName, setFullName] = useState('');
  const [roleType, setRoleType] = useState<'ELECTED_NAGARSEVAK' | 'AUTHORIZED_WARD_REPRESENTATIVE'>(
    'ELECTED_NAGARSEVAK'
  );
  const [officeTitle, setOfficeTitle] = useState('Elected Nagarsevak (VVCMC)');
  const [assignedWardId, setAssignedWardId] = useState('');
  const [termStart, setTermStart] = useState('2026-01-17');

  const canManage = staff.permissions.includes('reps:manage');
  const tr = (en: string, mr: string) => (lang === 'mr' ? mr : en);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    const [repRes, wardRes] = await Promise.all([
      opsFetch<{ representatives: RepresentativeRow[] }>('/representatives', { token }),
      opsFetch<{ wards: Array<{ wardId: string; wardNumber: number; wardNameEn: string }> }>('/wards', { token })
    ]);
    setLoading(false);
    if (!repRes.ok) {
      setError(repRes.message || 'Unable to load representatives.');
      return;
    }
    setReps(repRes.data?.representatives || []);
    if (wardRes.ok && wardRes.data?.wards) {
      setWards(wardRes.data.wards);
      if (!assignedWardId && wardRes.data.wards[0]) {
        setAssignedWardId(wardRes.data.wards[0].wardId);
      }
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCreateRep = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    const res = await opsFetch<{ representative: RepresentativeRow }>('/representatives', {
      method: 'POST',
      token,
      body: { fullName, roleType, officeTitle, assignedWardId, termStart }
    });
    if (!res.ok || !res.data?.representative) {
      setError(res.message || 'Could not create representative.');
      return;
    }
    setFullName('');
    setFeedback(
      tr(
        `Issued unique referral code ${res.data.representative.referralCode} for ${res.data.representative.fullName}.`,
        `${res.data.representative.fullName} यांच्यासाठी अद्वितीय संदर्भ कोड ${res.data.representative.referralCode} जारी झाला.`
      )
    );
    await load();
  };

  const handleUpdateStatus = async (repId: string, referralCodeStatus: 'active' | 'suspended' | 'expired') => {
    setError('');
    setFeedback('');
    const res = await opsFetch('/representatives/' + encodeURIComponent(repId) + '/status', {
      method: 'PATCH',
      token,
      body: {
        referralCodeStatus,
        reason: `Status updated to ${referralCodeStatus} via Operations Centre`
      }
    });
    if (!res.ok) {
      setError(res.message || 'Failed to update representative status.');
      return;
    }
    setFeedback(
      tr(
        `Representative status set to ${referralCodeStatus}. Historical attributions remain permanently preserved.`,
        `प्रतिनिधी स्थिती ${referralCodeStatus} केली गेली. मागील संदर्भ नोंदी कायम जतन राहतील.`
      )
    );
    await load();
  };

  return (
    <div className="space-y-5" data-testid="ops-representatives-panel">
      <div>
        <h2 className="text-xl font-extrabold text-[#10285D] font-marathi">
          {tr('Nagarsevak & Representative Referral Codes', 'नगरसेवक व प्रतिनिधी संदर्भ कोड')}
        </h2>
        <p className="text-xs text-slate-600 mt-0.5">
          {tr(
            'Strictly distinguishes Elected Nagarsevaks from Authorized Ward Representatives. Supports multiple active codes per ward and preserves historical attribution permanently.',
            'निवडून आलेले नगरसेवक आणि अधिकृत प्रभाग प्रतिनिधी यांची स्वतंत्र नोंद व ऐतिहासिक संदर्भ संरक्षण.'
          )}
        </p>
      </div>

      {error && <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-semibold text-rose-800">{error}</div>}
      {feedback && (
        <div data-testid="ops-rep-feedback" className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs font-semibold text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {canManage && (
        <form
          onSubmit={handleCreateRep}
          data-testid="ops-create-rep-form"
          className="rounded-xl bg-white border border-slate-200 p-5 space-y-3"
        >
          <div className="flex items-center gap-2 text-sm font-extrabold text-[#10285D]">
            <UserCheck className="w-4 h-4 text-[#073997]" />
            <span>{tr('Issue New Representative Referral Code (BVA-XXXXX)', 'नवीन प्रतिनिधी संदर्भ कोड जारी करा (BVA-XXXXX)')}</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <input
              type="text"
              data-testid="ops-rep-name-input"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder={tr('Representative Full Name', 'प्रतिनिधीचे पूर्ण नाव')}
              className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
            />
            <select
              data-testid="ops-rep-role-select"
              value={roleType}
              onChange={(e) => {
                const next = e.target.value as 'ELECTED_NAGARSEVAK' | 'AUTHORIZED_WARD_REPRESENTATIVE';
                setRoleType(next);
                setOfficeTitle(
                  next === 'ELECTED_NAGARSEVAK'
                    ? 'Elected Nagarsevak (VVCMC)'
                    : 'Authorized Ward Representative'
                );
              }}
              className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
            >
              <option value="ELECTED_NAGARSEVAK">Elected Nagarsevak</option>
              <option value="AUTHORIZED_WARD_REPRESENTATIVE">Authorized Ward Representative</option>
            </select>
            <select
              data-testid="ops-rep-ward-select"
              required
              value={assignedWardId}
              onChange={(e) => setAssignedWardId(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
            >
              {wards.map((w) => (
                <option key={w.wardId} value={w.wardId}>
                  Ward {w.wardNumber} — {w.wardNameEn}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={termStart}
              onChange={(e) => setTermStart(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
            />
            <button
              type="submit"
              data-testid="ops-rep-create-btn"
              disabled={!assignedWardId}
              className="px-4 py-2 rounded-lg bg-[#073997] hover:bg-[#10285D] disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
            >
              {tr('Generate Code', 'कोड तयार करा')}
            </button>
          </div>
        </form>
      )}

      {/* Representatives List */}
      <div className="rounded-xl bg-white border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-500">Loading representatives…</div>
        ) : reps.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            {tr(
              'No representative referral codes have been issued yet. Use the form above to assign an official ward representative.',
              'अद्याप कोणताही प्रतिनिधी संदर्भ कोड जारी केलेला नाही.'
            )}
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {reps.map((rep) => (
              <div
                key={rep.repId}
                data-testid={`ops-rep-row-${rep.referralCode}`}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-extrabold text-[#10285D] text-sm">{rep.fullName}</span>
                    <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 font-semibold text-[10.5px] text-slate-700">
                      {rep.roleType === 'ELECTED_NAGARSEVAK' ? 'Elected Nagarsevak' : 'Authorized Ward Rep'}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10.5px] font-bold uppercase ${
                        rep.referralCodeStatus === 'active'
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : 'bg-amber-50 text-amber-800 border border-amber-200'
                      }`}
                    >
                      {rep.referralCodeStatus}
                    </span>
                  </div>
                  <p className="text-slate-600">
                    Assigned <strong>Ward {rep.assignedWardNumber}</strong> ({rep.jurisdiction}) · Term from{' '}
                    {rep.termStart} · Historical Attributed Members:{' '}
                    <strong className="text-[#10285D]">{rep.historicalAttributedMembers}</strong>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span
                    data-testid="ops-rep-code-badge"
                    className="px-3 py-1.5 rounded-lg bg-[#F7F9FC] border border-[#073997]/25 font-mono font-bold text-[#073997] select-all"
                  >
                    {rep.referralCode}
                  </span>
                  {canManage && (
                    <>
                      {rep.referralCodeStatus === 'active' ? (
                        <button
                          type="button"
                          data-testid={`ops-rep-suspend-${rep.referralCode}`}
                          onClick={() => void handleUpdateStatus(rep.repId, 'suspended')}
                          className="px-2.5 py-1.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 font-bold cursor-pointer"
                        >
                          {tr('Suspend', 'स्थगित करा')}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void handleUpdateStatus(rep.repId, 'active')}
                          className="px-2.5 py-1.5 rounded-lg border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 font-bold cursor-pointer"
                        >
                          {tr('Reactivate', 'पुन्हा सक्रिय')}
                        </button>
                      )}
                      {rep.referralCodeStatus !== 'expired' && (
                        <button
                          type="button"
                          onClick={() => void handleUpdateStatus(rep.repId, 'expired')}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-bold cursor-pointer"
                        >
                          {tr('Expire', 'कालबाह्य')}
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="rounded-xl bg-[#F7F9FC] border border-slate-200 px-4 py-3 text-[11px] text-slate-600 flex items-start gap-2">
        <Shield className="w-4 h-4 text-[#073997] shrink-0 mt-0.5" />
        <span>
          {tr(
            'Suspending or expiring a representative’s code stops new enrollments under that code while preserving every historical attribution untouched. Outgoing representative referrals are never transferred to a successor.',
            'प्रतिनिधीचा कोड स्थगित किंवा कालबाह्य केल्यास नवीन नोंदणी थांबते, परंतु पूर्वीच्या सर्व नोंदी कायम जतन राहतात.'
          )}
        </span>
      </div>
    </div>
  );
};
