export const EOD_HOUR = 18; // v2 seam: move into user preferences

export function todayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysIso(baseDate: Date, days: number): string {
  const next = new Date(baseDate);
  next.setDate(next.getDate() + days);
  next.setHours(23, 59, 59, 999);
  return next.toISOString();
}

export function daysUntilWeekend(baseDate = new Date()): number {
  const day = baseDate.getDay(); // 0 = Sun, 6 = Sat
  if (day === 0) return 0;
  return 7 - day;
}

export function formatWindowRemaining(endsAtIso: string, now = new Date()): {
  label: string;
  urgent: boolean;
  expired: boolean;
} {
  const end = new Date(endsAtIso).getTime();
  const diffMs = end - now.getTime();
  const diffHours = Math.ceil(diffMs / (1000 * 60 * 60));
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  if (diffMs <= 0) {
    return { label: 'Expired', urgent: true, expired: true };
  }
  if (diffHours <= 24) {
    return { label: 'Ends today', urgent: true, expired: false };
  }
  if (diffDays === 1) {
    return { label: '1 day left', urgent: true, expired: false };
  }
  if (diffDays <= 2) {
    return { label: `${diffDays} days left`, urgent: true, expired: false };
  }
  return { label: `${diffDays} days left`, urgent: false, expired: false };
}

export function formatDeadlineBadge(deadline?: string): {
  label: string;
  overdue: boolean;
  soon: boolean;
} | null {
  if (!deadline) return null;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const [y, m, d] = deadline.split('-').map(Number);
  const target = new Date(y, m - 1, d);
  const diffDays = Math.round((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return { label: `${Math.abs(diffDays)}d overdue`, overdue: true, soon: false };
  }
  if (diffDays === 0) {
    return { label: 'Due today', overdue: false, soon: true };
  }
  if (diffDays <= 3) {
    return { label: `Due in ${diffDays}d`, overdue: false, soon: true };
  }
  return {
    label: `Due ${target.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`,
    overdue: false,
    soon: false,
  };
}

export function isEvening(date = new Date(), eodHour = EOD_HOUR): boolean {
  return date.getHours() >= eodHour;
}

export function formatShortDate(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}
