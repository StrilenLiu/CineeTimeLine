import { addDays, differenceInCalendarDays, format, parseISO } from 'date-fns';

export function toISODate(d: Date): string {
  return format(d, 'yyyy-MM-dd');
}

export function todayISO(): string {
  return toISODate(new Date());
}

export function addDaysISO(iso: string, n: number): string {
  return toISODate(addDays(parseISO(iso), n));
}

/** a - b，按日历日计算（不受夏令时影响） */
export function diffDays(a: string, b: string): number {
  return differenceInCalendarDays(parseISO(a), parseISO(b));
}

const WEEKDAYS_ZH = ['日', '一', '二', '三', '四', '五', '六'];

export function weekdayZH(iso: string): string {
  return WEEKDAYS_ZH[parseISO(iso).getDay()];
}

export function isWeekend(iso: string): boolean {
  const d = parseISO(iso).getDay();
  return d === 0 || d === 6;
}