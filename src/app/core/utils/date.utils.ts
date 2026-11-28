import { addDays, differenceInCalendarDays, format, parseISO } from 'date-fns';

export function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 12)}`;
  }
  const random = Math.random().toString(36).substring(2, 10);
  return `${prefix}_${Date.now().toString(36)}_${random}`;
}

export function todayLocalDate(): string {
  return format(new Date(), 'yyyy-MM-dd');
}

export function toLocalDateString(date: Date | string): string {
  if (typeof date === 'string') {
    if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return date;
    }
    return format(parseISO(date), 'yyyy-MM-dd');
  }
  return format(date, 'yyyy-MM-dd');
}

export function addDaysLocal(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const local = new Date(y, (m || 1) - 1, d || 1, 12, 0, 0);
  return format(addDays(local, days), 'yyyy-MM-dd');
}

export function daysBetweenLocal(fromDateStr: string, toDateStr: string): number {
  const [fy, fm, fd] = fromDateStr.split('-').map(Number);
  const [ty, tm, td] = toDateStr.split('-').map(Number);
  const from = new Date(fy, (fm || 1) - 1, fd || 1, 12, 0, 0);
  const to = new Date(ty, (tm || 1) - 1, td || 1, 12, 0, 0);
  return differenceInCalendarDays(to, from);
}

export function formatMinutesHuman(totalMinutes: number): string {
  const safe = Math.max(0, Math.round(totalMinutes));
  const hours = Math.floor(safe / 60);
  const mins = safe % 60;
  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
}

export function formatSecondsClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const pad = (n: number) => n.toString().padStart(2, '0');
  if (hrs > 0) {
    return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  }
  return `${pad(mins)}:${pad(secs)}`;
}
