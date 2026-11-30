import {
  addDays,
  addMonths,
  addQuarters,
  addWeeks,
  addYears,
  format,
  parseISO,
  startOfMonth,
  startOfQuarter,
  startOfWeek,
  startOfYear,
} from 'date-fns';
import { addDaysISO, diffDays, isWeekend, toISODate, weekday } from './time';
import type { Lang } from './time';

export type Tier = 'day' | 'week' | 'month' | 'quarter' | 'year';

export type DateFormat = 'long' | 'iso' | 'short';

export const MIN_PX_PER_DAY = 0.5;
export const MAX_PX_PER_DAY = 120;

export function clampPxPerDay(px: number): number {
  return Math.min(MAX_PX_PER_DAY, Math.max(MIN_PX_PER_DAY, px));
}

/** 根据缩放密度自适应刻度档位 */
export function tierForPxPerDay(px: number): Tier {
  if (px >= 32) return 'day';
  if (px >= 10) return 'week';
  if (px >= 3) return 'month';
  if (px >= 1) return 'quarter';
  return 'year';
}

/** 各档位代表缩放密度（用于视图档位直选） */
export const TIER_PRESET_PX: Record<Tier, number> = {
  day: 48,
  week: 16,
  month: 5,
  quarter: 1.5,
  year: 0.7,
};

export const TIER_LABEL: Record<Lang, Record<Tier, string>> = {
  zh: { day: '日', week: '周', month: '月', quarter: '季', year: '年' },
  en: { day: 'Day', week: 'Week', month: 'Month', quarter: 'Quarter', year: 'Year' },
};

export function dateToX(iso: string, originISO: string, pxPerDay: number): number {
  return diffDays(iso, originISO) * pxPerDay;
}

/** 像素 → 吸附到最近整天 */
export function xToISO(x: number, originISO: string, pxPerDay: number): string {
  return addDaysISO(originISO, Math.round(x / pxPerDay));
}

export interface Segment {
  start: string;
  label: string;
  sub?: string;
  x: number;
  width: number;
}

export interface HeaderModel {
  tier: Tier;
  major: Segment[];
  minor: Segment[];
  /** 周末底纹（仅 day/week 档位），已合并连续区间 */
  weekends: { x: number; width: number }[];
}

interface UnitSpec {
  startOf: (d: Date) => Date;
  add: (d: Date, n: number) => Date;
  label: (d: Date) => string;
  sub?: (d: Date) => string;
}

function units(lang: Lang) {
  const day: UnitSpec = {
    startOf: (d) => d,
    add: addDays,
    label: (d) => format(d, 'd'),
    sub: (d) => (lang === 'zh' ? `周${weekday(toISODate(d), 'zh')}` : weekday(toISODate(d), 'en')),
  };
  const week: UnitSpec = {
    startOf: (d) => startOfWeek(d, { weekStartsOn: 1 }),
    add: (d, n) => addWeeks(d, n),
    label: (d) => format(d, 'M/d'),
  };
  const month: UnitSpec = {
    startOf: startOfMonth,
    add: addMonths,
    label: (d) => (lang === 'zh' ? format(d, 'M月') : format(d, 'MMM')),
  };
  const monthMajor: UnitSpec = {
    ...month,
    label: (d) => (lang === 'zh' ? format(d, 'yyyy年M月') : format(d, 'MMM yyyy')),
  };
  const quarter: UnitSpec = {
    startOf: startOfQuarter,
    add: addQuarters,
    label: (d) => `Q${Math.floor(d.getMonth() / 3) + 1}`,
  };
  const year: UnitSpec = {
    startOf: startOfYear,
    add: addYears,
    label: (d) => (lang === 'zh' ? format(d, 'yyyy年') : format(d, 'yyyy')),
  };
  const decade: UnitSpec = {
    startOf: (d) => new Date(Math.floor(d.getFullYear() / 10) * 10, 0, 1),
    add: (d, n) => addYears(d, n * 10),
    label: (d) => `${d.getFullYear()}s`,
  };
  return { day, week, month, monthMajor, quarter, year, decade };
}

function buildSegments(
  unit: UnitSpec,
  originISO: string,
  totalDays: number,
  pxPerDay: number,
): Segment[] {
  const rangeStart = parseISO(originISO);
  const rangeEnd = addDays(rangeStart, totalDays);
  const totalWidth = totalDays * pxPerDay;
  const segments: Segment[] = [];
  let cur = unit.startOf(rangeStart);
  let guard = 0;
  while (cur < rangeEnd && guard++ < 20000) {
    const next = unit.add(cur, 1);
    const x = diffDays(toISODate(cur), originISO) * pxPerDay;
    const w = diffDays(toISODate(next), toISODate(cur)) * pxPerDay;
    const cx = Math.max(0, x);
    const cw = Math.min(totalWidth, x + w) - cx;
    if (cw > 0) {
      segments.push({ start: toISODate(cur), label: unit.label(cur), sub: unit.sub?.(cur), x: cx, width: cw });
    }
    cur = next;
  }
  return segments;
}

function buildWeekends(originISO: string, totalDays: number, pxPerDay: number) {
  const out: { x: number; width: number }[] = [];
  let runStart = -1;
  for (let i = 0; i <= totalDays; i++) {
    const iso = addDaysISO(originISO, i);
    if (isWeekend(iso)) {
      if (runStart < 0) runStart = i;
    } else if (runStart >= 0) {
      out.push({ x: runStart * pxPerDay, width: (i - runStart) * pxPerDay });
      runStart = -1;
    }
  }
  if (runStart >= 0) out.push({ x: runStart * pxPerDay, width: (totalDays - runStart) * pxPerDay });
  return out;
}

export function buildHeader(
  originISO: string,
  totalDays: number,
  pxPerDay: number,
  lang: Lang = 'zh',
  fmt: DateFormat = 'long',
  showWeekday = true,
): HeaderModel {
  const tier = tierForPxPerDay(pxPerDay);
  const u = units(lang);
  const dayUnit: UnitSpec = showWeekday ? u.day : { ...u.day, sub: undefined };
  const minorUnit = { day: dayUnit, week: u.week, month: u.month, quarter: u.quarter, year: u.year }[tier];
  const monthMajor: UnitSpec =
    fmt === 'iso'
      ? { ...u.monthMajor, label: (d) => format(d, 'yyyy-MM') }
      : fmt === 'short'
        ? { ...u.monthMajor, label: (d) => format(d, 'yy-MM') }
        : u.monthMajor;
  const majorUnit = tier === 'day' || tier === 'week' ? monthMajor : tier === 'year' ? u.decade : u.year;
  return {
    tier,
    major: buildSegments(majorUnit, originISO, totalDays, pxPerDay),
    minor: buildSegments(minorUnit, originISO, totalDays, pxPerDay),
    weekends: tier === 'day' || tier === 'week' ? buildWeekends(originISO, totalDays, pxPerDay) : [],
  };
}

/** 表头高度：日档位隐藏周几时稍矮 */
export function headerHeight(tier: Tier, showWeekday: boolean): number {
  return tier === 'day' && !showWeekday ? 44 : 52;
}