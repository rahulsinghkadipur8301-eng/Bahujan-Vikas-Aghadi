import { SQL, and, eq, gte, ilike, inArray, isNotNull, isNull, lte, ne, not, notInArray, or, sql } from 'drizzle-orm';
import { bvaEventAttendance, bvaMemberships } from '../db/schema.ts';
import {
  AGE_BAND_LABELS,
  AgeBandKey,
  GENDER_OPTIONS,
  MOTHER_TONGUE_OPTIONS,
  calculateAgeFromDob,
  classifyAgeBand,
  normalizeBloodGroupCode
} from '../utils/membershipRules.ts';
import { SMALL_LOCALITY_PRIVACY_THRESHOLD } from './opsRbac.ts';

export type LogicalCombinator = 'AND' | 'OR';

export type FilterOperator =
  | 'eq'
  | 'neq'
  | 'in'
  | 'not_in'
  | 'contains'
  | 'gte'
  | 'lte'
  | 'between'
  | 'is_empty'
  | 'is_not_empty';

export type OperationalFieldKey =
  | 'wardId'
  | 'wardNumber'
  | 'locality'
  | 'stationTown'
  | 'pinCode'
  | 'recordStatus'
  | 'cardStatus'
  | 'correctionStatus'
  | 'cardLanguage'
  | 'primaryEnrollmentSource'
  | 'membershipCode'
  | 'fullName'
  | 'bloodGroup'
  | 'issuedDate'
  | 'hasReferral'
  | 'eventAttendedId';

export type DemographicFieldKey =
  | 'gender'
  | 'motherTongue'
  | 'ageBand'
  | 'age';

export type FilterFieldKey = OperationalFieldKey | DemographicFieldKey;

export interface FilterCondition {
  type: 'condition';
  id?: string;
  field: FilterFieldKey;
  operator: FilterOperator;
  value?: string | number | boolean | string[] | number[] | [string | number, string | number] | null;
}

export interface FilterGroup {
  type: 'group';
  id?: string;
  combinator: LogicalCombinator;
  children: FilterNode[];
}

export type FilterNode = FilterCondition | FilterGroup;

export const OPERATIONAL_FIELDS: ReadonlySet<string> = new Set<OperationalFieldKey>([
  'wardId',
  'wardNumber',
  'locality',
  'stationTown',
  'pinCode',
  'recordStatus',
  'cardStatus',
  'correctionStatus',
  'cardLanguage',
  'primaryEnrollmentSource',
  'membershipCode',
  'fullName',
  'bloodGroup',
  'issuedDate',
  'hasReferral',
  'eventAttendedId'
]);

export const DEMOGRAPHIC_FIELDS: ReadonlySet<string> = new Set<DemographicFieldKey>([
  'gender',
  'motherTongue',
  'ageBand',
  'age'
]);

const MAX_DEPTH = 4;
const MAX_CONDITIONS = 24;

export interface FilterValidationResult {
  valid: boolean;
  errors: string[];
  containsDemographicFields: boolean;
  conditionCount: number;
  humanSummary: string;
}

function isValidIsoDate(val: unknown): val is string {
  return typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val.trim());
}

function toIstDayStartUtc(isoDate: string): Date {
  // Asia/Kolkata is UTC+05:30
  return new Date(`${isoDate}T00:00:00.000+05:30`);
}

function toIstDayEndUtc(isoDate: string): Date {
  return new Date(`${isoDate}T23:59:59.999+05:30`);
}

function validateNode(
  node: unknown,
  scope: 'operational' | 'demographic',
  depth: number,
  state: { count: number; errors: string[]; hasDemographic: boolean }
): string {
  if (!node || typeof node !== 'object') {
    state.errors.push('Filter node must be a valid object.');
    return '';
  }

  const candidate = node as Partial<FilterNode>;
  if (candidate.type === 'group') {
    if (depth > MAX_DEPTH) {
      state.errors.push(`Filter nesting exceeds maximum allowed depth of ${MAX_DEPTH}.`);
      return '';
    }
    const combinator = candidate.combinator === 'OR' ? 'OR' : candidate.combinator === 'AND' ? 'AND' : null;
    if (!combinator) {
      state.errors.push('Filter group combinator must be AND or OR.');
      return '';
    }
    const children = Array.isArray(candidate.children) ? candidate.children : [];

    // Contradiction detection inside an AND group
    if (combinator === 'AND') {
      const exactEqByField = new Map<string, Set<string>>();
      let minAge: number | null = null;
      let maxAge: number | null = null;
      let minDate = '';
      let maxDate = '';

      for (const child of children) {
        if (child && typeof child === 'object' && (child as FilterCondition).type === 'condition') {
          const c = child as FilterCondition;
          if (c.operator === 'eq' && c.value !== undefined && c.value !== null && !Array.isArray(c.value)) {
            const set = exactEqByField.get(c.field) || new Set<string>();
            set.add(String(c.value).trim().toLowerCase());
            exactEqByField.set(c.field, set);
          }
          if (c.field === 'age') {
            if (c.operator === 'gte' && typeof Number(c.value) === 'number' && Number.isFinite(Number(c.value))) {
              minAge = minAge === null ? Number(c.value) : Math.max(minAge, Number(c.value));
            }
            if (c.operator === 'lte' && typeof Number(c.value) === 'number' && Number.isFinite(Number(c.value))) {
              maxAge = maxAge === null ? Number(c.value) : Math.min(maxAge, Number(c.value));
            }
            if (c.operator === 'between' && Array.isArray(c.value) && c.value.length === 2) {
              const lo = Number(c.value[0]);
              const hi = Number(c.value[1]);
              if (Number.isFinite(lo) && Number.isFinite(hi)) {
                minAge = minAge === null ? lo : Math.max(minAge, lo);
                maxAge = maxAge === null ? hi : Math.min(maxAge, hi);
              }
            }
          }
          if (c.field === 'issuedDate') {
            if (c.operator === 'gte' && isValidIsoDate(c.value)) {
              if (!minDate || c.value > minDate) minDate = c.value;
            }
            if (c.operator === 'lte' && isValidIsoDate(c.value)) {
              if (!maxDate || c.value < maxDate) maxDate = c.value;
            }
            if (c.operator === 'between' && Array.isArray(c.value) && c.value.length === 2) {
              if (isValidIsoDate(c.value[0])) {
                if (!minDate || c.value[0] > minDate) minDate = c.value[0];
              }
              if (isValidIsoDate(c.value[1])) {
                if (!maxDate || c.value[1] < maxDate) maxDate = c.value[1];
              }
            }
          }
        }
      }

      for (const [field, values] of exactEqByField.entries()) {
        if (values.size > 1 && field !== 'eventAttendedId') {
          state.errors.push(
            `Contradictory AND conditions on "${field}": cannot equal multiple distinct values simultaneously (use OR or "is one of").`
          );
        }
      }
      if (minAge !== null && maxAge !== null && minAge > maxAge) {
        state.errors.push(`Contradictory age range: minimum age (${minAge}) exceeds maximum age (${maxAge}).`);
      }
      if (minDate && maxDate && minDate > maxDate) {
        state.errors.push(`Contradictory date range: start date (${minDate}) is after end date (${maxDate}).`);
      }
    }

    const childSummaries = children
      .map((child) => validateNode(child, scope, depth + 1, state))
      .filter(Boolean);

    if (childSummaries.length === 0) return '';
    if (childSummaries.length === 1) return childSummaries[0];
    return `(${childSummaries.join(` ${combinator} `)})`;
  }

  if (candidate.type !== 'condition') {
    state.errors.push('Filter node type must be "group" or "condition".');
    return '';
  }

  state.count += 1;
  if (state.count > MAX_CONDITIONS) {
    state.errors.push(`Query exceeds maximum allowed conditions (${MAX_CONDITIONS}).`);
    return '';
  }

  const field = String(candidate.field || '');
  const isOp = OPERATIONAL_FIELDS.has(field);
  const isDemo = DEMOGRAPHIC_FIELDS.has(field);

  if (!isOp && !isDemo) {
    state.errors.push(`Unsupported filter field "${field}".`);
    return '';
  }

  if (isDemo) {
    state.hasDemographic = true;
    if (scope === 'operational') {
      state.errors.push(
        `Privacy safeguard: demographic field "${field}" cannot be used to retrieve individual member lists. Use Aggregate Demographic Analytics instead.`
      );
      return '';
    }
  }

  const op = candidate.operator;
  const validOps: FilterOperator[] = [
    'eq',
    'neq',
    'in',
    'not_in',
    'contains',
    'gte',
    'lte',
    'between',
    'is_empty',
    'is_not_empty'
  ];
  if (!op || !validOps.includes(op)) {
    state.errors.push(`Invalid operator "${String(op)}" for field "${field}".`);
    return '';
  }

  const val = candidate.value;
  if (op === 'is_empty' || op === 'is_not_empty') {
    return `${field} ${op === 'is_empty' ? 'is not provided' : 'is provided'}`;
  }

  if (op === 'between') {
    if (!Array.isArray(val) || val.length !== 2) {
      state.errors.push(`Operator "between" on "${field}" requires a [from, to] pair.`);
      return '';
    }
    if (field === 'issuedDate') {
      if (!isValidIsoDate(val[0]) || !isValidIsoDate(val[1])) {
        state.errors.push('Date range values must use YYYY-MM-DD format.');
        return '';
      }
      if (val[0] > val[1]) {
        state.errors.push(`Date range start (${val[0]}) cannot be after end (${val[1]}).`);
        return '';
      }
      return `${field} between ${val[0]} and ${val[1]}`;
    }
    if (field === 'age') {
      const lo = Number(val[0]);
      const hi = Number(val[1]);
      if (!Number.isFinite(lo) || !Number.isFinite(hi) || lo < 0 || hi > 125 || lo > hi) {
        state.errors.push('Age range must be valid numbers between 0 and 125 with min <= max.');
        return '';
      }
      return `age between ${lo} and ${hi}`;
    }
    state.errors.push(`Operator "between" is only supported on issuedDate and age.`);
    return '';
  }

  if (op === 'in' || op === 'not_in') {
    const arr = Array.isArray(val) ? val : typeof val === 'string' ? [val] : [];
    if (arr.length === 0 || arr.length > 50) {
      state.errors.push(`Operator "${op}" on "${field}" requires between 1 and 50 values.`);
      return '';
    }
    return `${field} ${op === 'in' ? 'in' : 'not in'} [${arr.join(', ')}]`;
  }

  if (field === 'issuedDate' && (op === 'eq' || op === 'gte' || op === 'lte')) {
    if (!isValidIsoDate(val)) {
      state.errors.push(`Field "issuedDate" requires a valid YYYY-MM-DD date.`);
      return '';
    }
    return `${field} ${op} ${val}`;
  }

  if (field === 'age') {
    const n = Number(val);
    if (!Number.isFinite(n) || n < 0 || n > 125) {
      state.errors.push(`Field "age" requires a number between 0 and 125.`);
      return '';
    }
    return `age ${op} ${n}`;
  }

  if (field === 'wardNumber') {
    const n = Number(val);
    if (!Number.isInteger(n) || n <= 0) {
      state.errors.push(`Field "wardNumber" requires a positive integer.`);
      return '';
    }
    return `wardNumber ${op} ${n}`;
  }

  if (val === undefined || val === null || String(val).trim() === '') {
    state.errors.push(`Field "${field}" requires a non-empty value.`);
    return '';
  }

  return `${field} ${op} "${String(val).trim()}"`;
}

export function validateFilterTree(
  tree: FilterGroup | null | undefined,
  scope: 'operational' | 'demographic'
): FilterValidationResult {
  if (!tree || !Array.isArray(tree.children) || tree.children.length === 0) {
    return {
      valid: true,
      errors: [],
      containsDemographicFields: false,
      conditionCount: 0,
      humanSummary: 'All records (no active filters)'
    };
  }

  const state = { count: 0, errors: [] as string[], hasDemographic: false };
  const humanSummary = validateNode(tree, scope, 0, state) || 'All records';
  return {
    valid: state.errors.length === 0,
    errors: state.errors,
    containsDemographicFields: state.hasDemographic,
    conditionCount: state.count,
    humanSummary
  };
}

function escapeLikePattern(raw: string): string {
  return raw.replace(/[%_\\]/g, (m) => `\\${m}`);
}

function compileOperationalCondition(cond: FilterCondition): SQL | undefined {
  const op = cond.operator;
  const val = cond.value;

  switch (cond.field) {
    case 'wardId': {
      if (op === 'is_empty') return isNull(bvaMemberships.residentialWardId);
      if (op === 'is_not_empty') return isNotNull(bvaMemberships.residentialWardId);
      if (op === 'in' && Array.isArray(val)) {
        return inArray(bvaMemberships.residentialWardId, val.map(String));
      }
      if (op === 'not_in' && Array.isArray(val)) {
        return or(
          isNull(bvaMemberships.residentialWardId),
          notInArray(bvaMemberships.residentialWardId, val.map(String))
        );
      }
      const s = String(val || '').trim();
      if (op === 'neq') {
        return or(isNull(bvaMemberships.residentialWardId), ne(bvaMemberships.residentialWardId, s));
      }
      return eq(bvaMemberships.residentialWardId, s);
    }
    case 'wardNumber': {
      if (op === 'is_empty') return isNull(bvaMemberships.residentialWardNumber);
      if (op === 'is_not_empty') return isNotNull(bvaMemberships.residentialWardNumber);
      if (op === 'in' && Array.isArray(val)) {
        return inArray(
          bvaMemberships.residentialWardNumber,
          val.map((v) => Number(v)).filter((n) => Number.isInteger(n))
        );
      }
      if (op === 'not_in' && Array.isArray(val)) {
        return notInArray(
          bvaMemberships.residentialWardNumber,
          val.map((v) => Number(v)).filter((n) => Number.isInteger(n))
        );
      }
      const num = Number(val);
      if (op === 'neq') return ne(bvaMemberships.residentialWardNumber, num);
      if (op === 'gte') return gte(bvaMemberships.residentialWardNumber, num);
      if (op === 'lte') return lte(bvaMemberships.residentialWardNumber, num);
      return eq(bvaMemberships.residentialWardNumber, num);
    }
    case 'locality': {
      const s = String(val || '').trim();
      if (op === 'contains') return ilike(bvaMemberships.locality, `%${escapeLikePattern(s)}%`);
      if (op === 'neq') return ne(bvaMemberships.locality, s);
      if (op === 'in' && Array.isArray(val)) return inArray(bvaMemberships.locality, val.map(String));
      if (op === 'not_in' && Array.isArray(val)) return notInArray(bvaMemberships.locality, val.map(String));
      return ilike(bvaMemberships.locality, escapeLikePattern(s));
    }
    case 'stationTown': {
      const s = String(val || '').trim();
      if (op === 'contains') return ilike(bvaMemberships.stationTown, `%${escapeLikePattern(s)}%`);
      if (op === 'neq') return ne(bvaMemberships.stationTown, s);
      if (op === 'in' && Array.isArray(val)) return inArray(bvaMemberships.stationTown, val.map(String));
      if (op === 'not_in' && Array.isArray(val)) return notInArray(bvaMemberships.stationTown, val.map(String));
      return ilike(bvaMemberships.stationTown, escapeLikePattern(s));
    }
    case 'pinCode': {
      const s = String(val || '').trim();
      if (op === 'is_empty') return eq(bvaMemberships.pinCode, '');
      if (op === 'is_not_empty') return ne(bvaMemberships.pinCode, '');
      if (op === 'contains') return ilike(bvaMemberships.pinCode, `%${escapeLikePattern(s)}%`);
      if (op === 'neq') return ne(bvaMemberships.pinCode, s);
      if (op === 'in' && Array.isArray(val)) return inArray(bvaMemberships.pinCode, val.map(String));
      return eq(bvaMemberships.pinCode, s);
    }
    case 'recordStatus': {
      if (op === 'in' && Array.isArray(val)) return inArray(bvaMemberships.recordStatus, val.map(String));
      if (op === 'not_in' && Array.isArray(val)) return notInArray(bvaMemberships.recordStatus, val.map(String));
      const s = String(val || '').trim();
      if (op === 'neq') return ne(bvaMemberships.recordStatus, s);
      return eq(bvaMemberships.recordStatus, s);
    }
    case 'cardStatus': {
      if (op === 'in' && Array.isArray(val)) return inArray(bvaMemberships.cardStatus, val.map(String));
      if (op === 'not_in' && Array.isArray(val)) return notInArray(bvaMemberships.cardStatus, val.map(String));
      const s = String(val || '').trim();
      if (op === 'neq') return ne(bvaMemberships.cardStatus, s);
      return eq(bvaMemberships.cardStatus, s);
    }
    case 'correctionStatus': {
      if (op === 'in' && Array.isArray(val)) return inArray(bvaMemberships.correctionStatus, val.map(String));
      if (op === 'not_in' && Array.isArray(val)) return notInArray(bvaMemberships.correctionStatus, val.map(String));
      const s = String(val || '').trim();
      if (op === 'neq') return ne(bvaMemberships.correctionStatus, s);
      return eq(bvaMemberships.correctionStatus, s);
    }
    case 'cardLanguage': {
      if (op === 'in' && Array.isArray(val)) return inArray(bvaMemberships.cardLanguage, val.map(String));
      if (op === 'not_in' && Array.isArray(val)) return notInArray(bvaMemberships.cardLanguage, val.map(String));
      const s = String(val || '').trim();
      if (op === 'neq') return ne(bvaMemberships.cardLanguage, s);
      return eq(bvaMemberships.cardLanguage, s);
    }
    case 'primaryEnrollmentSource': {
      if (op === 'in' && Array.isArray(val)) {
        return inArray(bvaMemberships.primaryEnrollmentSource, val.map(String));
      }
      if (op === 'not_in' && Array.isArray(val)) {
        return notInArray(bvaMemberships.primaryEnrollmentSource, val.map(String));
      }
      const s = String(val || '').trim();
      if (op === 'neq') return ne(bvaMemberships.primaryEnrollmentSource, s);
      return eq(bvaMemberships.primaryEnrollmentSource, s);
    }
    case 'membershipCode': {
      const s = String(val || '').trim().toUpperCase();
      if (op === 'contains') return ilike(bvaMemberships.membershipCode, `%${escapeLikePattern(s)}%`);
      if (op === 'neq') return ne(bvaMemberships.membershipCode, s);
      if (op === 'in' && Array.isArray(val)) {
        return inArray(bvaMemberships.membershipCode, val.map((v) => String(v).trim().toUpperCase()));
      }
      return eq(bvaMemberships.membershipCode, s);
    }
    case 'fullName': {
      const s = String(val || '').trim();
      if (op === 'eq') return ilike(bvaMemberships.fullName, escapeLikePattern(s));
      if (op === 'neq') return not(ilike(bvaMemberships.fullName, escapeLikePattern(s)));
      return ilike(bvaMemberships.fullName, `%${escapeLikePattern(s)}%`);
    }
    case 'bloodGroup': {
      if (op === 'is_empty') return isNull(bvaMemberships.bloodGroup);
      if (op === 'is_not_empty') return isNotNull(bvaMemberships.bloodGroup);
      if (op === 'in' && Array.isArray(val)) {
        const list = val.map((v) => normalizeBloodGroupCode(String(v))).filter((v): v is NonNullable<typeof v> => Boolean(v));
        return list.length > 0 ? inArray(bvaMemberships.bloodGroup, list) : sql`FALSE`;
      }
      if (op === 'not_in' && Array.isArray(val)) {
        const list = val.map((v) => normalizeBloodGroupCode(String(v))).filter((v): v is NonNullable<typeof v> => Boolean(v));
        return list.length > 0
          ? or(isNull(bvaMemberships.bloodGroup), notInArray(bvaMemberships.bloodGroup, list))
          : undefined;
      }
      const norm = normalizeBloodGroupCode(String(val || '')) || String(val || '').trim().toUpperCase();
      if (op === 'neq') return or(isNull(bvaMemberships.bloodGroup), ne(bvaMemberships.bloodGroup, norm));
      return eq(bvaMemberships.bloodGroup, norm);
    }
    case 'issuedDate': {
      if (op === 'between' && Array.isArray(val) && val.length === 2) {
        return and(
          gte(bvaMemberships.issuedAt, toIstDayStartUtc(String(val[0]))),
          lte(bvaMemberships.issuedAt, toIstDayEndUtc(String(val[1])))
        );
      }
      const d = String(val || '').trim();
      if (op === 'gte') return gte(bvaMemberships.issuedAt, toIstDayStartUtc(d));
      if (op === 'lte') return lte(bvaMemberships.issuedAt, toIstDayEndUtc(d));
      return and(
        gte(bvaMemberships.issuedAt, toIstDayStartUtc(d)),
        lte(bvaMemberships.issuedAt, toIstDayEndUtc(d))
      );
    }
    case 'hasReferral': {
      const wantsRef = val === true || String(val).toLowerCase() === 'true' || String(val) === 'yes';
      return wantsRef
        ? ne(bvaMemberships.primaryEnrollmentSource, 'DIRECT')
        : eq(bvaMemberships.primaryEnrollmentSource, 'DIRECT');
    }
    case 'eventAttendedId': {
      const eventId = String(val || '').trim();
      const existsSubquery = sql`EXISTS (
        SELECT 1 FROM ${bvaEventAttendance}
        WHERE ${bvaEventAttendance.membershipCode} = ${bvaMemberships.membershipCode}
          AND ${bvaEventAttendance.eventId} = ${eventId}
          AND ${bvaEventAttendance.attendanceStatus} != 'voided'
      )`;
      return op === 'neq' ? not(existsSubquery) : existsSubquery;
    }
    default:
      return undefined;
  }
}

export function compileOperationalFilterToSql(tree: FilterGroup | null | undefined): SQL | undefined {
  if (!tree || !Array.isArray(tree.children) || tree.children.length === 0) return undefined;
  const compiledChildren: SQL[] = [];
  for (const child of tree.children) {
    if (child.type === 'group') {
      const sub = compileOperationalFilterToSql(child);
      if (sub) compiledChildren.push(sub);
    } else if (child.type === 'condition') {
      const c = compileOperationalCondition(child);
      if (c) compiledChildren.push(c);
    }
  }
  if (compiledChildren.length === 0) return undefined;
  if (compiledChildren.length === 1) return compiledChildren[0];
  return tree.combinator === 'OR' ? or(...compiledChildren) : and(...compiledChildren);
}

/**
 * Pure record evaluator supporting BOTH operational and demographic filter trees
 * (used for server-side aggregate demographic engine and unit/synthetic-scale testing).
 */
export interface FilterableMemberSnapshot {
  membershipCode: string;
  fullName: string;
  bloodGroup?: string | null;
  wardId: string | null;
  wardNumber: number | null;
  locality: string;
  stationTown: string;
  pinCode: string;
  recordStatus: string;
  cardStatus: string;
  correctionStatus: string;
  cardLanguage: string;
  primaryEnrollmentSource: string;
  issuedAt: Date | string;
  dateOfBirth: string | null;
  gender: string | null;
  motherTongue: string | null;
  attendedEventIds?: ReadonlySet<string>;
}

function evaluateConditionOnSnapshot(
  cond: FilterCondition,
  rec: FilterableMemberSnapshot,
  now: Date
): boolean {
  const op = cond.operator;
  const val = cond.value;

  if (cond.field === 'age') {
    const age = calculateAgeFromDob(rec.dateOfBirth, now);
    if (op === 'is_empty') return age === null;
    if (op === 'is_not_empty') return age !== null;
    if (age === null) return false;
    if (op === 'between' && Array.isArray(val) && val.length === 2) {
      return age >= Number(val[0]) && age <= Number(val[1]);
    }
    const target = Number(val);
    if (op === 'eq') return age === target;
    if (op === 'neq') return age !== target;
    if (op === 'gte') return age >= target;
    if (op === 'lte') return age <= target;
    return false;
  }

  if (cond.field === 'ageBand') {
    const band = classifyAgeBand(calculateAgeFromDob(rec.dateOfBirth, now));
    if (op === 'in' && Array.isArray(val)) return val.map(String).includes(band);
    if (op === 'not_in' && Array.isArray(val)) return !val.map(String).includes(band);
    if (op === 'neq') return band !== String(val);
    return band === String(val);
  }

  if (cond.field === 'gender') {
    const g = rec.gender || 'not_provided';
    if (op === 'is_empty') return !rec.gender;
    if (op === 'is_not_empty') return Boolean(rec.gender);
    if (op === 'in' && Array.isArray(val)) return val.map(String).includes(g);
    if (op === 'not_in' && Array.isArray(val)) return !val.map(String).includes(g);
    if (op === 'neq') return g !== String(val);
    return g === String(val);
  }

  if (cond.field === 'motherTongue') {
    const mt = rec.motherTongue || 'not_provided';
    if (op === 'is_empty') return !rec.motherTongue;
    if (op === 'is_not_empty') return Boolean(rec.motherTongue);
    if (op === 'in' && Array.isArray(val)) return val.map(String).includes(mt);
    if (op === 'not_in' && Array.isArray(val)) return !val.map(String).includes(mt);
    if (op === 'neq') return mt !== String(val);
    return mt === String(val);
  }

  if (cond.field === 'issuedDate') {
    const dt = typeof rec.issuedAt === 'string' ? new Date(rec.issuedAt) : rec.issuedAt;
    const ms = dt.getTime();
    if (Number.isNaN(ms)) return false;
    if (op === 'between' && Array.isArray(val) && val.length === 2) {
      return ms >= toIstDayStartUtc(String(val[0])).getTime() && ms <= toIstDayEndUtc(String(val[1])).getTime();
    }
    const d = String(val || '').trim();
    if (op === 'gte') return ms >= toIstDayStartUtc(d).getTime();
    if (op === 'lte') return ms <= toIstDayEndUtc(d).getTime();
    return ms >= toIstDayStartUtc(d).getTime() && ms <= toIstDayEndUtc(d).getTime();
  }

  if (cond.field === 'hasReferral') {
    const wantsRef = val === true || String(val).toLowerCase() === 'true' || String(val) === 'yes';
    const hasRef = rec.primaryEnrollmentSource !== 'DIRECT';
    return wantsRef ? hasRef : !hasRef;
  }

  if (cond.field === 'eventAttendedId') {
    const has = Boolean(rec.attendedEventIds?.has(String(val || '').trim()));
    return op === 'neq' ? !has : has;
  }

  const rawFieldMap: Record<string, string | number | null> = {
    wardId: rec.wardId,
    wardNumber: rec.wardNumber,
    locality: rec.locality,
    stationTown: rec.stationTown,
    pinCode: rec.pinCode,
    recordStatus: rec.recordStatus,
    cardStatus: rec.cardStatus,
    correctionStatus: rec.correctionStatus,
    cardLanguage: rec.cardLanguage,
    primaryEnrollmentSource: rec.primaryEnrollmentSource,
    membershipCode: rec.membershipCode,
    fullName: rec.fullName,
    bloodGroup: rec.bloodGroup ?? null
  };

  const actual = rawFieldMap[cond.field];
  if (op === 'is_empty') return actual === null || actual === undefined || String(actual).trim() === '';
  if (op === 'is_not_empty') return actual !== null && actual !== undefined && String(actual).trim() !== '';

  const actualStr = actual === null || actual === undefined ? '' : String(actual);
  if (op === 'contains') {
    return actualStr.toLowerCase().includes(String(val || '').trim().toLowerCase());
  }
  if (op === 'in' && Array.isArray(val)) {
    return val.map((v) => String(v).toLowerCase()).includes(actualStr.toLowerCase());
  }
  if (op === 'not_in' && Array.isArray(val)) {
    return !val.map((v) => String(v).toLowerCase()).includes(actualStr.toLowerCase());
  }
  if (op === 'neq') {
    return actualStr.toLowerCase() !== String(val || '').trim().toLowerCase();
  }
  if (op === 'gte' && typeof actual === 'number') return actual >= Number(val);
  if (op === 'lte' && typeof actual === 'number') return actual <= Number(val);
  return actualStr.toLowerCase() === String(val || '').trim().toLowerCase();
}

export function evaluateFilterTreeOnSnapshot(
  tree: FilterGroup | null | undefined,
  rec: FilterableMemberSnapshot,
  now: Date = new Date()
): boolean {
  if (!tree || !Array.isArray(tree.children) || tree.children.length === 0) return true;
  if (tree.combinator === 'OR') {
    return tree.children.some((child) =>
      child.type === 'group'
        ? evaluateFilterTreeOnSnapshot(child, rec, now)
        : evaluateConditionOnSnapshot(child, rec, now)
    );
  }
  return tree.children.every((child) =>
    child.type === 'group'
      ? evaluateFilterTreeOnSnapshot(child, rec, now)
      : evaluateConditionOnSnapshot(child, rec, now)
  );
}

// ============================================================================
// PRIVACY-PRESERVING AGGREGATE DEMOGRAPHIC ANALYTICS & DISCLOSURE CONTROL
// ============================================================================

export interface SuppressedBucket {
  key: string;
  label: string;
  count: number | null;
  displayCount: string;
  percentage: number | null;
  displayPercentage: string;
  suppressed: boolean;
  suppressionReason?: 'below_threshold' | 'complementary_disclosure_guard';
}

export interface AggregateDemographicReport {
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

/**
 * Applies BOTH primary small-cell suppression (< threshold) AND secondary complementary
 * suppression (if exactly 1 non-zero bucket is suppressed, also suppress the next-smallest
 * non-zero bucket so the hidden count cannot be deduced by subtracting from the total!).
 */
export function applyComplementarySuppression(
  rawBuckets: Array<{ key: string; label: string; rawCount: number }>,
  totalMatched: number,
  threshold = SMALL_LOCALITY_PRIVACY_THRESHOLD
): SuppressedBucket[] {
  const totalTooSmall = totalMatched > 0 && totalMatched < threshold;
  const primarySuppressedKeys = new Set<string>();
  const complementarySuppressedKeys = new Set<string>();

  for (const b of rawBuckets) {
    if (totalTooSmall && b.rawCount > 0) {
      primarySuppressedKeys.add(b.key);
    } else if (b.rawCount > 0 && b.rawCount < threshold) {
      primarySuppressedKeys.add(b.key);
    }
  }

  // Secondary / complementary disclosure guard: if only 1 cell is suppressed, hide the smallest unsuppressed non-zero cell
  if (!totalTooSmall && primarySuppressedKeys.size === 1) {
    const unsuppressedNonZero = rawBuckets
      .filter((b) => b.rawCount >= threshold && !primarySuppressedKeys.has(b.key))
      .sort((a, b) => a.rawCount - b.rawCount);
    if (unsuppressedNonZero.length > 0) {
      complementarySuppressedKeys.add(unsuppressedNonZero[0].key);
    }
  }

  return rawBuckets.map((b) => {
    if (primarySuppressedKeys.has(b.key)) {
      return {
        key: b.key,
        label: b.label,
        count: null,
        displayCount: `<${threshold} (Suppressed)`,
        percentage: null,
        displayPercentage: 'Suppressed',
        suppressed: true,
        suppressionReason: 'below_threshold'
      };
    }
    if (complementarySuppressedKeys.has(b.key)) {
      return {
        key: b.key,
        label: b.label,
        count: null,
        displayCount: 'Suppressed (Privacy Guard)',
        percentage: null,
        displayPercentage: 'Suppressed',
        suppressed: true,
        suppressionReason: 'complementary_disclosure_guard'
      };
    }
    const pct = totalMatched > 0 ? Number(((b.rawCount / totalMatched) * 100).toFixed(1)) : 0;
    return {
      key: b.key,
      label: b.label,
      count: b.rawCount,
      displayCount: String(b.rawCount),
      percentage: pct,
      displayPercentage: `${pct.toFixed(1)}%`,
      suppressed: false
    };
  });
}

export function computeSuppressedDemographicReport(params: {
  records: FilterableMemberSnapshot[];
  filterTree?: FilterGroup | null;
  filterSummary: string;
  threshold?: number;
  now?: Date;
}): AggregateDemographicReport {
  const now = params.now || new Date();
  const threshold = params.threshold ?? SMALL_LOCALITY_PRIVACY_THRESHOLD;
  const matched = params.records.filter((r) => evaluateFilterTreeOnSnapshot(params.filterTree, r, now));
  const total = matched.length;
  const totalSuppressed = total > 0 && total < threshold;

  const ageCounts = new Map<AgeBandKey, number>();
  const ageKeys: AgeBandKey[] = ['under_18', '18_25', '26_35', '36_45', '46_60', 'over_60', 'unknown'];
  for (const k of ageKeys) ageCounts.set(k, 0);

  const genderCounts = new Map<string, number>();
  for (const g of GENDER_OPTIONS) genderCounts.set(g.value, 0);
  genderCounts.set('not_provided', 0);

  const mtCounts = new Map<string, number>();
  for (const mt of MOTHER_TONGUE_OPTIONS) mtCounts.set(mt.value, 0);
  mtCounts.set('not_provided', 0);

  for (const r of matched) {
    const band = classifyAgeBand(calculateAgeFromDob(r.dateOfBirth, now));
    ageCounts.set(band, (ageCounts.get(band) || 0) + 1);

    const gKey = r.gender && genderCounts.has(r.gender) ? r.gender : 'not_provided';
    genderCounts.set(gKey, (genderCounts.get(gKey) || 0) + 1);

    const mtKey = r.motherTongue && mtCounts.has(r.motherTongue) ? r.motherTongue : 'not_provided';
    mtCounts.set(mtKey, (mtCounts.get(mtKey) || 0) + 1);
  }

  const byAgeBand = applyComplementarySuppression(
    ageKeys.map((k) => ({ key: k, label: AGE_BAND_LABELS[k], rawCount: ageCounts.get(k) || 0 })),
    total,
    threshold
  );

  const byGender = applyComplementarySuppression(
    [
      ...GENDER_OPTIONS.map((g) => ({ key: g.value, label: g.en, rawCount: genderCounts.get(g.value) || 0 })),
      { key: 'not_provided', label: 'Not provided', rawCount: genderCounts.get('not_provided') || 0 }
    ],
    total,
    threshold
  );

  const byMotherTongue = applyComplementarySuppression(
    [
      ...MOTHER_TONGUE_OPTIONS.map((m) => ({ key: m.value, label: m.en, rawCount: mtCounts.get(m.value) || 0 })),
      { key: 'not_provided', label: 'Not provided', rawCount: mtCounts.get('not_provided') || 0 }
    ].filter((b) => b.rawCount > 0 || b.key === 'marathi' || b.key === 'hindi' || b.key === 'gujarati' || b.key === 'not_provided'),
    total,
    threshold
  );

  return {
    generatedAt: now.toISOString(),
    suppressionThreshold: threshold,
    privacyNotice:
      'Privacy-protected aggregate statistics only. No individual member names, mobile numbers, addresses, photographs, or membership IDs are included. Cells with fewer than 5 members (and complementary disclosure cells) are suppressed.',
    appliedFilterSummary: params.filterSummary,
    matchedTotalSuppressed: totalSuppressed,
    matchedTotal: totalSuppressed ? null : total,
    matchedTotalDisplay: totalSuppressed ? `<${threshold} (Suppressed)` : String(total),
    unknownDobCount: totalSuppressed ? 0 : ageCounts.get('unknown') || 0,
    unknownGenderCount: totalSuppressed ? 0 : genderCounts.get('not_provided') || 0,
    unknownMotherTongueCount: totalSuppressed ? 0 : mtCounts.get('not_provided') || 0,
    byAgeBand,
    byGender,
    byMotherTongue
  };
}

/**
 * Overlapping-query differencing guard: tracks recent demographic queries per staff actor
 * and blocks rapid narrow-delta overlapping queries (e.g., querying age 20-40 then 20-39)
 * that could otherwise be subtracted to isolate a small group (<5) of individuals.
 */
export class DemographicDifferencingGuard {
  private readonly history = new Map<
    string,
    Array<{ ts: number; signature: string; matchedCount: number; ageBounds?: [number, number] | null }>
  >();
  private readonly windowMs: number;
  private readonly maxDistinctPerWindow: number;
  private readonly minDelta: number;

  constructor(options?: { windowMs?: number; maxDistinctPerWindow?: number; minDelta?: number }) {
    this.windowMs = options?.windowMs ?? 10 * 60 * 1000;
    this.maxDistinctPerWindow = options?.maxDistinctPerWindow ?? 25;
    this.minDelta = options?.minDelta ?? SMALL_LOCALITY_PRIVACY_THRESHOLD;
  }

  public checkAndRecord(params: {
    actorKey: string;
    signature: string;
    matchedCount: number;
    ageBounds?: [number, number] | null;
    nowMs?: number;
  }): { allowed: boolean; reason?: string } {
    const now = params.nowMs ?? Date.now();
    const list = (this.history.get(params.actorKey) || []).filter((e) => now - e.ts < this.windowMs);

    // Identical repeated query is harmless (same result)
    if (list.some((e) => e.signature === params.signature)) {
      this.history.set(params.actorKey, list);
      return { allowed: true };
    }

    if (list.length >= this.maxDistinctPerWindow) {
      return {
        allowed: false,
        reason:
          'Too many distinct demographic queries in a short window. Wait a few minutes to prevent overlapping-query re-identification.'
      };
    }

    // Check narrow-delta overlapping age-range differencing (e.g. age [18,40] vs [18,39] with small count delta)
    if (params.ageBounds) {
      const [lo, hi] = params.ageBounds;
      for (const prev of list) {
        if (!prev.ageBounds) continue;
        const [pLo, pHi] = prev.ageBounds;
        const sameStartNarrowEnd = lo === pLo && Math.abs(hi - pHi) > 0 && Math.abs(hi - pHi) <= 2;
        const sameEndNarrowStart = hi === pHi && Math.abs(lo - pLo) > 0 && Math.abs(lo - pLo) <= 2;
        const countDelta = Math.abs(prev.matchedCount - params.matchedCount);
        if ((sameStartNarrowEnd || sameEndNarrowStart) && countDelta > 0 && countDelta < this.minDelta) {
          return {
            allowed: false,
            reason:
              'Privacy guard blocked an overlapping narrow-range demographic query whose difference could reveal a group smaller than 5 individuals.'
          };
        }
      }
    }

    list.push({
      ts: now,
      signature: params.signature,
      matchedCount: params.matchedCount,
      ageBounds: params.ageBounds ?? null
    });
    this.history.set(params.actorKey, list);
    return { allowed: true };
  }
}

export function extractAgeBoundsFromTree(tree: FilterGroup | null | undefined): [number, number] | null {
  if (!tree) return null;
  let lo: number | null = null;
  let hi: number | null = null;
  const visit = (node: FilterNode) => {
    if (node.type === 'group') {
      node.children.forEach(visit);
      return;
    }
    if (node.field === 'age') {
      if (node.operator === 'between' && Array.isArray(node.value) && node.value.length === 2) {
        lo = Number(node.value[0]);
        hi = Number(node.value[1]);
      } else if (node.operator === 'gte') {
        lo = Number(node.value);
      } else if (node.operator === 'lte') {
        hi = Number(node.value);
      }
    }
  };
  visit(tree);
  if (lo !== null || hi !== null) {
    return [lo ?? 0, hi ?? 125];
  }
  return null;
}
