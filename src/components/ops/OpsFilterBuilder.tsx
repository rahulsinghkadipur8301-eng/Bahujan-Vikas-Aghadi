import React, { useEffect, useState } from 'react';
import {
  BookmarkPlus,
  Filter,
  FolderPlus,
  Plus,
  RotateCcw,
  Trash2,
  X
} from 'lucide-react';
import {
  AGE_BAND_LABELS,
  BLOOD_GROUP_OPTIONS,
  GENDER_OPTIONS,
  MOTHER_TONGUE_OPTIONS
} from '../../utils/membershipRules';
import { OpsLang, opsFetch } from './opsApi';

export type FilterMode = 'operational' | 'demographic';

export interface UiFilterCondition {
  type: 'condition';
  id: string;
  field: string;
  operator: string;
  value: string | string[];
}

export interface UiFilterGroup {
  type: 'group';
  id: string;
  combinator: 'AND' | 'OR';
  children: Array<UiFilterCondition | UiFilterGroup>;
}

interface SavedViewItem {
  viewId: string;
  scope: string;
  name: string;
  filterTree: UiFilterGroup;
  columns: string[];
  createdByStaffEmail: string;
  isShared: boolean;
}

interface FieldOptionDef {
  key: string;
  label: string;
  kind: 'text' | 'select' | 'date' | 'number' | 'boolean';
  operators: Array<{ value: string; label: string }>;
  options?: Array<{ value: string; label: string }>;
  demographicOnly?: boolean;
}

const OPERATIONAL_FIELD_DEFS: FieldOptionDef[] = [
  {
    key: 'wardId',
    label: 'Ward ID',
    kind: 'text',
    operators: [
      { value: 'eq', label: 'equals' },
      { value: 'neq', label: 'not equals' },
      { value: 'is_empty', label: 'is unassigned' },
      { value: 'is_not_empty', label: 'is assigned' }
    ]
  },
  {
    key: 'wardNumber',
    label: 'Ward Number',
    kind: 'number',
    operators: [
      { value: 'eq', label: 'equals' },
      { value: 'gte', label: '>=' },
      { value: 'lte', label: '<=' }
    ]
  },
  {
    key: 'locality',
    label: 'Locality / Area',
    kind: 'text',
    operators: [
      { value: 'contains', label: 'contains' },
      { value: 'eq', label: 'equals' },
      { value: 'neq', label: 'not equals' }
    ]
  },
  {
    key: 'stationTown',
    label: 'Station / Town',
    kind: 'text',
    operators: [
      { value: 'contains', label: 'contains' },
      { value: 'eq', label: 'equals' }
    ]
  },
  {
    key: 'pinCode',
    label: 'PIN Code',
    kind: 'text',
    operators: [
      { value: 'eq', label: 'equals' },
      { value: 'contains', label: 'contains' },
      { value: 'is_empty', label: 'is empty' }
    ]
  },
  {
    key: 'bloodGroup',
    label: 'Blood Group',
    kind: 'select',
    operators: [
      { value: 'eq', label: 'is' },
      { value: 'neq', label: 'is not' },
      { value: 'is_empty', label: 'not set' },
      { value: 'is_not_empty', label: 'is set' }
    ],
    options: BLOOD_GROUP_OPTIONS.map((bg) => ({ value: bg, label: bg }))
  },
  {
    key: 'recordStatus',
    label: 'Membership Status',
    kind: 'select',
    operators: [
      { value: 'eq', label: 'is' },
      { value: 'neq', label: 'is not' }
    ],
    options: [
      { value: 'active', label: 'Active' },
      { value: 'inactive', label: 'Inactive' },
      { value: 'revoked', label: 'Revoked' },
      { value: 'cancelled', label: 'Cancelled' }
    ]
  },
  {
    key: 'cardStatus',
    label: 'Card Status',
    kind: 'select',
    operators: [
      { value: 'eq', label: 'is' },
      { value: 'neq', label: 'is not' }
    ],
    options: [
      { value: 'issued', label: 'Issued' },
      { value: 'regenerated', label: 'Regenerated' },
      { value: 'revoked', label: 'Revoked' }
    ]
  },
  {
    key: 'correctionStatus',
    label: 'Correction Status',
    kind: 'select',
    operators: [
      { value: 'eq', label: 'is' },
      { value: 'neq', label: 'is not' }
    ],
    options: [
      { value: 'none', label: 'None' },
      { value: 'pending_review', label: 'Pending Review' },
      { value: 'corrected', label: 'Corrected' }
    ]
  },
  {
    key: 'cardLanguage',
    label: 'Card Language',
    kind: 'select',
    operators: [{ value: 'eq', label: 'is' }],
    options: [
      { value: 'en', label: 'English' },
      { value: 'mr', label: 'Marathi' },
      { value: 'hi', label: 'Hindi' },
      { value: 'gu', label: 'Gujarati' }
    ]
  },
  {
    key: 'primaryEnrollmentSource',
    label: 'Enrollment Source',
    kind: 'select',
    operators: [
      { value: 'eq', label: 'is' },
      { value: 'neq', label: 'is not' }
    ],
    options: [
      { value: 'DIRECT', label: 'Direct' },
      { value: 'WARD_REPRESENTATIVE', label: 'Ward Representative' },
      { value: 'MEMBER_REFERRAL', label: 'Member Referral' },
      { value: 'NAMED_PERSON_REFERRAL', label: 'Named Person Referral' }
    ]
  },
  {
    key: 'issuedDate',
    label: 'Registration Date (IST)',
    kind: 'date',
    operators: [
      { value: 'between', label: 'between' },
      { value: 'gte', label: 'on or after' },
      { value: 'lte', label: 'on or before' },
      { value: 'eq', label: 'exact date' }
    ]
  },
  {
    key: 'hasReferral',
    label: 'Has Referral',
    kind: 'select',
    operators: [{ value: 'eq', label: 'is' }],
    options: [
      { value: 'true', label: 'Yes (Referred)' },
      { value: 'false', label: 'No (Direct)' }
    ]
  },
  {
    key: 'eventAttendedId',
    label: 'Attended Event ID',
    kind: 'text',
    operators: [
      { value: 'eq', label: 'attended' },
      { value: 'neq', label: 'did not attend' }
    ]
  }
];

const DEMOGRAPHIC_FIELD_DEFS: FieldOptionDef[] = [
  {
    key: 'ageBand',
    label: 'Age Band',
    kind: 'select',
    demographicOnly: true,
    operators: [
      { value: 'eq', label: 'is' },
      { value: 'neq', label: 'is not' }
    ],
    options: Object.entries(AGE_BAND_LABELS).map(([value, label]) => ({ value, label }))
  },
  {
    key: 'age',
    label: 'Exact / Range Age (Years)',
    kind: 'number',
    demographicOnly: true,
    operators: [
      { value: 'between', label: 'between' },
      { value: 'gte', label: '>=' },
      { value: 'lte', label: '<=' },
      { value: 'eq', label: 'equals' }
    ]
  },
  {
    key: 'gender',
    label: 'Gender (Aggregate Only)',
    kind: 'select',
    demographicOnly: true,
    operators: [
      { value: 'eq', label: 'is' },
      { value: 'neq', label: 'is not' },
      { value: 'is_empty', label: 'not provided' }
    ],
    options: [
      ...GENDER_OPTIONS.map((g) => ({ value: g.value, label: g.en })),
      { value: 'not_provided', label: 'Not provided' }
    ]
  },
  {
    key: 'motherTongue',
    label: 'Mother Tongue (Aggregate Only)',
    kind: 'select',
    demographicOnly: true,
    operators: [
      { value: 'eq', label: 'is' },
      { value: 'neq', label: 'is not' },
      { value: 'is_empty', label: 'not provided' }
    ],
    options: [
      ...MOTHER_TONGUE_OPTIONS.map((m) => ({ value: m.value, label: m.en })),
      { value: 'not_provided', label: 'Not provided' }
    ]
  }
];

export function createEmptyFilterGroup(): UiFilterGroup {
  return {
    type: 'group',
    id: `grp_${Math.random().toString(36).slice(2, 8)}`,
    combinator: 'AND',
    children: []
  };
}

function makeDefaultCondition(mode: FilterMode): UiFilterCondition {
  return mode === 'demographic'
    ? {
        type: 'condition',
        id: `c_${Math.random().toString(36).slice(2, 8)}`,
        field: 'ageBand',
        operator: 'eq',
        value: '26_35'
      }
    : {
        type: 'condition',
        id: `c_${Math.random().toString(36).slice(2, 8)}`,
        field: 'recordStatus',
        operator: 'eq',
        value: 'active'
      };
}

export function serializeFilterTreeForApi(group: UiFilterGroup): Record<string, unknown> {
  return {
    type: 'group',
    combinator: group.combinator,
    children: group.children
      .map((child) => {
        if (child.type === 'group') {
          return serializeFilterTreeForApi(child);
        }
        if (child.operator === 'is_empty' || child.operator === 'is_not_empty') {
          return {
            type: 'condition',
            field: child.field,
            operator: child.operator
          };
        }
        if (child.operator === 'between') {
          const pair = Array.isArray(child.value) ? child.value : ['', ''];
          const v0 = (pair[0] || '').trim();
          const v1 = (pair[1] || '').trim();
          if (!v0 || !v1) return null;
          return {
            type: 'condition',
            field: child.field,
            operator: 'between',
            value: child.field === 'age' || child.field === 'wardNumber' ? [Number(v0), Number(v1)] : [v0, v1]
          };
        }
        const strVal = Array.isArray(child.value) ? child.value[0] || '' : String(child.value || '').trim();
        if (!strVal) return null;
        return {
          type: 'condition',
          field: child.field,
          operator: child.operator,
          value: child.field === 'age' || child.field === 'wardNumber' ? Number(strVal) : strVal
        };
      })
      .filter(Boolean)
  };
}

export function countFilterConditions(group: UiFilterGroup): number {
  let total = 0;
  for (const ch of group.children) {
    total += ch.type === 'group' ? countFilterConditions(ch) : 1;
  }
  return total;
}

interface OpsFilterBuilderProps {
  token: string;
  lang: OpsLang;
  mode: FilterMode;
  scope: 'members' | 'ward' | 'demographics';
  value: UiFilterGroup;
  onChange: (next: UiFilterGroup) => void;
  onApply: () => void;
  onClear: () => void;
  activeColumns?: string[];
  onRestoreColumns?: (cols: string[]) => void;
  errorMessage?: string | null;
}

export const OpsFilterBuilder: React.FC<OpsFilterBuilderProps> = ({
  token,
  lang,
  mode,
  scope,
  value,
  onChange,
  onApply,
  onClear,
  activeColumns,
  onRestoreColumns,
  errorMessage
}) => {
  const tr = (en: string, mr: string) => (lang === 'mr' ? mr : en);
  const availableFields =
    mode === 'demographic'
      ? [...DEMOGRAPHIC_FIELD_DEFS, ...OPERATIONAL_FIELD_DEFS]
      : OPERATIONAL_FIELD_DEFS;

  const [savedViews, setSavedViews] = useState<SavedViewItem[]>([]);
  const [saveName, setSaveName] = useState('');
  const [savingView, setSavingView] = useState(false);
  const [viewNotice, setViewNotice] = useState<string | null>(null);

  const loadSavedViews = async () => {
    const res = await opsFetch<{ views: SavedViewItem[] }>(`/v7/filter-views?scope=${scope}`, { token });
    if (res.ok && res.data?.views) {
      setSavedViews(res.data.views);
    }
  };

  useEffect(() => {
    void loadSavedViews();
  }, [token, scope]);

  const handleSaveView = async () => {
    const clean = saveName.trim();
    if (clean.length < 2) return;
    setSavingView(true);
    setViewNotice(null);
    const res = await opsFetch<{ ok: boolean; viewId: string }>('/v7/filter-views', {
      method: 'POST',
      token,
      body: {
        scope,
        name: clean,
        filterTree: serializeFilterTreeForApi(value),
        columns: activeColumns || [],
        isShared: true
      }
    });
    setSavingView(false);
    if (res.ok) {
      setSaveName('');
      setViewNotice(tr('Filter view saved.', 'फिल्टर दृश्य जतन केले.'));
      void loadSavedViews();
    } else {
      setViewNotice(res.message || 'Unable to save filter view.');
    }
  };

  const handleDeleteView = async (viewId: string) => {
    const res = await opsFetch(`/v7/filter-views/${encodeURIComponent(viewId)}`, {
      method: 'DELETE',
      token
    });
    if (res.ok) {
      setSavedViews((prev) => prev.filter((v) => v.viewId !== viewId));
    }
  };

  const renderGroup = (
    group: UiFilterGroup,
    depth: number,
    onUpdateGroup: (updated: UiFilterGroup) => void,
    onRemoveGroup?: () => void
  ) => {
    return (
      <div
        key={group.id}
        className={`rounded-xl border p-3 space-y-2.5 ${
          depth === 0 ? 'bg-slate-50/70 border-slate-200' : 'bg-white border-slate-300'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
              {tr('Match', 'जुळणी')}
            </span>
            <div className="inline-flex rounded-lg border border-slate-300 bg-white overflow-hidden">
              <button
                type="button"
                onClick={() => onUpdateGroup({ ...group, combinator: 'AND' })}
                className={`px-2.5 py-1 text-[11px] font-extrabold cursor-pointer ${
                  group.combinator === 'AND'
                    ? 'bg-[#10285D] text-white'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                ALL (AND)
              </button>
              <button
                type="button"
                onClick={() => onUpdateGroup({ ...group, combinator: 'OR' })}
                className={`px-2.5 py-1 text-[11px] font-extrabold cursor-pointer ${
                  group.combinator === 'OR'
                    ? 'bg-[#073997] text-white'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                ANY (OR)
              </button>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                onUpdateGroup({
                  ...group,
                  children: [...group.children, makeDefaultCondition(mode)]
                })
              }
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-300 hover:border-[#073997] text-[11px] font-bold text-[#10285D] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              {tr('Add Condition', 'अट जोडा')}
            </button>
            {depth < 3 && (
              <button
                type="button"
                onClick={() =>
                  onUpdateGroup({
                    ...group,
                    children: [
                      ...group.children,
                      {
                        type: 'group',
                        id: `grp_${Math.random().toString(36).slice(2, 8)}`,
                        combinator: group.combinator === 'AND' ? 'OR' : 'AND',
                        children: [makeDefaultCondition(mode)]
                      }
                    ]
                  })
                }
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-300 hover:border-[#073997] text-[11px] font-bold text-slate-700 cursor-pointer"
              >
                <FolderPlus className="w-3.5 h-3.5" />
                {tr('Add Group', 'गट जोडा')}
              </button>
            )}
            {onRemoveGroup && (
              <button
                type="button"
                onClick={onRemoveGroup}
                className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                aria-label="Remove group"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {group.children.length === 0 ? (
          <p className="text-xs text-slate-500 py-1">
            {tr(
              'No conditions added yet. Click "Add Condition" to filter records.',
              'अद्याप कोणतीही अट जोडलेली नाही. नोंदी फिल्टर करण्यासाठी "अट जोडा" वर क्लिक करा.'
            )}
          </p>
        ) : (
          <div className="space-y-2">
            {group.children.map((child, idx) => {
              if (child.type === 'group') {
                return renderGroup(
                  child,
                  depth + 1,
                  (updatedSub) => {
                    const nextChildren = [...group.children];
                    nextChildren[idx] = updatedSub;
                    onUpdateGroup({ ...group, children: nextChildren });
                  },
                  () => {
                    const nextChildren = group.children.filter((_, i) => i !== idx);
                    onUpdateGroup({ ...group, children: nextChildren });
                  }
                );
              }

              const fieldDef =
                availableFields.find((f) => f.key === child.field) || availableFields[0];
              const isNoValueOp = child.operator === 'is_empty' || child.operator === 'is_not_empty';
              const isBetween = child.operator === 'between';

              const updateCond = (patch: Partial<UiFilterCondition>) => {
                const nextChildren = [...group.children];
                nextChildren[idx] = { ...child, ...patch };
                onUpdateGroup({ ...group, children: nextChildren });
              };

              return (
                <div
                  key={child.id}
                  className="flex flex-wrap items-center gap-2 bg-white border border-slate-200 rounded-lg p-2"
                >
                  {idx > 0 && (
                    <span className="text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                      {group.combinator}
                    </span>
                  )}

                  <select
                    value={child.field}
                    onChange={(e) => {
                      const nextField = availableFields.find((f) => f.key === e.target.value) || availableFields[0];
                      const nextOp = nextField.operators[0]?.value || 'eq';
                      const defaultVal =
                        nextOp === 'between'
                          ? ['', '']
                          : nextField.options?.[0]?.value || '';
                      updateCond({ field: nextField.key, operator: nextOp, value: defaultVal });
                    }}
                    className="h-8 px-2 rounded-md border border-slate-300 text-xs font-semibold text-[#15243A] bg-white"
                  >
                    {availableFields.map((f) => (
                      <option key={f.key} value={f.key}>
                        {f.label}
                      </option>
                    ))}
                  </select>

                  <select
                    value={child.operator}
                    onChange={(e) => {
                      const op = e.target.value;
                      updateCond({
                        operator: op,
                        value:
                          op === 'between'
                            ? ['', '']
                            : Array.isArray(child.value)
                            ? child.value[0] || ''
                            : child.value
                      });
                    }}
                    className="h-8 px-2 rounded-md border border-slate-300 text-xs font-medium text-slate-700 bg-white"
                  >
                    {fieldDef.operators.map((op) => (
                      <option key={op.value} value={op.value}>
                        {op.label}
                      </option>
                    ))}
                  </select>

                  {!isNoValueOp && isBetween && (
                    <div className="flex items-center gap-1.5">
                      <input
                        type={fieldDef.kind === 'date' ? 'date' : 'number'}
                        value={Array.isArray(child.value) ? child.value[0] || '' : ''}
                        onChange={(e) => {
                          const pair = Array.isArray(child.value) ? [...child.value] : ['', ''];
                          pair[0] = e.target.value;
                          updateCond({ value: pair });
                        }}
                        placeholder={fieldDef.kind === 'number' ? 'Min' : 'From'}
                        className="h-8 w-32 px-2 rounded-md border border-slate-300 text-xs bg-white"
                      />
                      <span className="text-[11px] text-slate-400">to</span>
                      <input
                        type={fieldDef.kind === 'date' ? 'date' : 'number'}
                        value={Array.isArray(child.value) ? child.value[1] || '' : ''}
                        onChange={(e) => {
                          const pair = Array.isArray(child.value) ? [...child.value] : ['', ''];
                          pair[1] = e.target.value;
                          updateCond({ value: pair });
                        }}
                        placeholder={fieldDef.kind === 'number' ? 'Max' : 'To'}
                        className="h-8 w-32 px-2 rounded-md border border-slate-300 text-xs bg-white"
                      />
                    </div>
                  )}

                  {!isNoValueOp && !isBetween && fieldDef.kind === 'select' && fieldDef.options && (
                    <select
                      value={Array.isArray(child.value) ? child.value[0] || '' : child.value}
                      onChange={(e) => updateCond({ value: e.target.value })}
                      className="h-8 px-2 rounded-md border border-slate-300 text-xs bg-white min-w-[140px]"
                    >
                      {fieldDef.options.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  )}

                  {!isNoValueOp && !isBetween && fieldDef.kind !== 'select' && (
                    <input
                      type={
                        fieldDef.kind === 'date'
                          ? 'date'
                          : fieldDef.kind === 'number'
                          ? 'number'
                          : 'text'
                      }
                      value={Array.isArray(child.value) ? child.value[0] || '' : child.value}
                      onChange={(e) => updateCond({ value: e.target.value })}
                      placeholder={
                        fieldDef.key === 'wardId'
                          ? 'e.g. VVCMC-W01'
                          : fieldDef.key === 'eventAttendedId'
                          ? 'e.g. EVT-...'
                          : 'Enter value...'
                      }
                      className="h-8 px-2.5 rounded-md border border-slate-300 text-xs bg-white min-w-[150px]"
                    />
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      const nextChildren = group.children.filter((_, i) => i !== idx);
                      onUpdateGroup({ ...group, children: nextChildren });
                    }}
                    className="ml-auto p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                    aria-label="Remove condition"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-[#073997]" />
          <h3 className="text-xs font-extrabold uppercase tracking-wide text-[#10285D]">
            {mode === 'demographic'
              ? tr('Multi-Dimensional Aggregate Demographic Filter (Zero PII)', 'बहु-आयामी लोकसंख्याशास्त्रीय फिल्टर')
              : tr('Operational Multi-Condition Filter Builder', 'बहु-अट फिल्टर बिल्डर')}
          </h3>
        </div>

        {/* Saved Filter Views Selector */}
        {savedViews.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold text-slate-500">
              {tr('Saved Views:', 'जतन केलेली दृश्ये:')}
            </span>
            {savedViews.slice(0, 6).map((sv) => (
              <div
                key={sv.viewId}
                className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 text-[11px]"
              >
                <button
                  type="button"
                  onClick={() => {
                    onChange(sv.filterTree);
                    if (onRestoreColumns && Array.isArray(sv.columns) && sv.columns.length > 0) {
                      onRestoreColumns(sv.columns);
                    }
                  }}
                  className="px-2 py-1 font-bold text-[#10285D] hover:text-[#073997] cursor-pointer"
                >
                  {sv.name}
                </button>
                <button
                  type="button"
                  onClick={() => void handleDeleteView(sv.viewId)}
                  className="px-1.5 py-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                  title="Delete saved view"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {renderGroup(value, 0, onChange)}

      {errorMessage && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">
          {errorMessage}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={saveName}
            onChange={(e) => setSaveName(e.target.value)}
            placeholder={tr('Save current filter view as...', 'हे फिल्टर दृश्य जतन करा...')}
            className="h-8 px-2.5 rounded-lg border border-slate-300 text-xs w-52 bg-white"
          />
          <button
            type="button"
            disabled={savingView || saveName.trim().length < 2}
            onClick={() => void handleSaveView()}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-50 text-xs font-bold text-slate-700 cursor-pointer"
          >
            <BookmarkPlus className="w-3.5 h-3.5" />
            {tr('Save View', 'जतन करा')}
          </button>
          {viewNotice && <span className="text-[11px] font-semibold text-emerald-700">{viewNotice}</span>}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-600 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {tr('Clear All', 'सर्व काढा')}
          </button>
          <button
            type="button"
            onClick={onApply}
            className="inline-flex items-center gap-1.5 h-8 px-4 rounded-lg bg-[#073997] hover:bg-[#10285D] text-xs font-extrabold text-white cursor-pointer"
          >
            {tr('Apply Filters', 'फिल्टर लागू करा')}
          </button>
        </div>
      </div>
    </div>
  );
};
