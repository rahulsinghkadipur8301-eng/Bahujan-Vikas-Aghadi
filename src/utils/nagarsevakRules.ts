import { NagarsevakRecord } from '../data/dossier/nagarsevaks2026';
import { Lang } from '../data/dossier/types';

export interface NagarsevakFilterInput {
  query?: string;
  ward?: number | 'all';
}

const SEAT_LETTER_MR: Record<string, string> = {
  A: 'अ',
  B: 'ब',
  C: 'क',
  D: 'ड'
};

export function getDistinctNagarsevakWards(records: readonly NagarsevakRecord[]): number[] {
  const unique = new Set<number>();
  for (const r of records) {
    if (r.wardNumber > 0) unique.add(r.wardNumber);
  }
  return Array.from(unique).sort((a, b) => a - b);
}

export function getLocalizedNagarsevakName(record: NagarsevakRecord, lang: Lang): string {
  return record.localizedName[lang] || record.name;
}

export function formatLocalizedSeatLabel(record: NagarsevakRecord, lang: Lang): string {
  if (lang === 'mr') {
    const letter = SEAT_LETTER_MR[record.seatLetter] || record.seatLetter;
    return `प्रभाग ${record.wardNumber} · जागा ${letter}`;
  }
  if (lang === 'hi') {
    return `प्रभाग ${record.wardNumber} · सीट ${record.seatLetter}`;
  }
  return `Ward ${record.wardNumber} · Seat ${record.seatLetter}`;
}

export function filterNagarsevaks(
  records: readonly NagarsevakRecord[],
  input: NagarsevakFilterInput
): NagarsevakRecord[] {
  const q = (input.query || '').trim().toLowerCase();
  const ward = input.ward ?? 'all';

  return records.filter((item) => {
    if (ward !== 'all' && item.wardNumber !== ward) {
      return false;
    }
    if (!q) return true;
    return (
      item.name.toLowerCase().includes(q) ||
      item.localizedName.mr.toLowerCase().includes(q) ||
      item.localizedName.hi.toLowerCase().includes(q) ||
      item.seat.toLowerCase().includes(q) ||
      `ward ${item.wardNumber}`.includes(q) ||
      `prabhag ${item.wardNumber}`.includes(q) ||
      `प्रभाग ${item.wardNumber}`.includes(q) ||
      String(item.srNo) === q
    );
  });
}

export function countFullSweepWards(records: readonly NagarsevakRecord[]): number {
  const counts = new Map<number, number>();
  for (const r of records) {
    counts.set(r.wardNumber, (counts.get(r.wardNumber) || 0) + 1);
  }
  let fullSweeps = 0;
  for (const count of counts.values()) {
    if (count >= 4) fullSweeps += 1;
  }
  return fullSweeps;
}

export interface NagarsevakScrollMetrics {
  canScroll: boolean;
  progressPct: number;
  isAtBottom: boolean;
  maxScrollTop: number;
  totalCount: number;
}

export function computeNagarsevakScrollMetrics(
  scrollTop: number,
  scrollHeight: number,
  clientHeight: number,
  totalCount: number
): NagarsevakScrollMetrics {
  const safeHeight = Math.max(0, scrollHeight);
  const safeClient = Math.max(0, clientHeight);
  const maxScrollTop = Math.max(0, safeHeight - safeClient);
  const canScroll = totalCount > 0 && maxScrollTop > 8;

  if (!canScroll) {
    return {
      canScroll: false,
      progressPct: totalCount > 0 ? 100 : 0,
      isAtBottom: true,
      maxScrollTop: 0,
      totalCount
    };
  }

  const clampedTop = Math.min(maxScrollTop, Math.max(0, scrollTop));
  const progressPct = Math.round((clampedTop / maxScrollTop) * 100);
  const isAtBottom = clampedTop >= maxScrollTop - 8;

  return {
    canScroll: true,
    progressPct,
    isAtBottom,
    maxScrollTop,
    totalCount
  };
}

