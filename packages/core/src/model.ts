import { addDaysISO, diffDays, todayISO } from './time';

export type GradDir = 'lr' | 'tb' | 'd1' | 'd2';
export type FillType = 'solid' | 'gradient' | 'frosted' | 'refract' | 'aqua' | 'liquid';

export interface FillStyle {
  type: FillType;
  /** 渐变方向：lr 左右 / tb 上下 / d1 对角↘ / d2 对角↗ */
  dir: GradDir;
  /** 渐变第二色 */
  color2: string;
}

export const DEFAULT_FILL: FillStyle = { type: 'solid', dir: 'lr', color2: '#ffffff' };

export interface Task {
  id: string;
  groupId: string;
  name: string;
  /** ISO 日期 yyyy-MM-dd，含当天 */
  start: string;
  /** ISO 日期 yyyy-MM-dd，含当天 */
  end: string;
  color: string;
  /** 0 = 方条，1 = 胶囊（圆角 = radius × 条高/2） */
  radius: number;
  /** 边框粗细 px，0 = 无边框 */
  borderWidth: number;
  borderColor: string;
  fill: FillStyle;
  /** 整体透明度 0~1 */
  opacity: number;
}

export interface Group {
  id: string;
  name: string;
  collapsed: boolean;
  /** 自动排列：组内任务按 开始→结束→名称 排序 */
  autoSort: boolean;
}

export interface Project {
  id: string;
  name: string;
  groups: Group[];
  tasks: Task[];
}

export const TASK_COLORS = [
  '#f2a7bb',
  '#f5c08a',
  '#8ecae6',
  '#a8d5a2',
  '#cdb4db',
  '#2f6f5e',
  '#e76f51',
  '#6d8ea0',
];

/** 边框经典预设：白 / 灰 / 黑 */
export const BORDER_PRESETS = ['#ffffff', '#8a8a8a', '#1c1c1c'];

/** 比给定颜色稍深（f=0.25 表示深 25%） */
export function darken(hex: string, f = 0.25): string {
  const c = hex.replace('#', '');
  if (c.length !== 6) return hex;
  const ch = (i: number) => {
    const v = Math.round(parseInt(c.slice(i, i + 2), 16) * (1 - f));
    return Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0');
  };
  return `#${ch(0)}${ch(2)}${ch(4)}`;
}

/** 比给定颜色稍浅（向白色靠拢） */
export function lighten(hex: string, f = 0.3): string {
  const c = hex.replace('#', '');
  if (c.length !== 6) return hex;
  const ch = (i: number) => {
    const v = Math.round(parseInt(c.slice(i, i + 2), 16) + (255 - parseInt(c.slice(i, i + 2), 16)) * f);
    return Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0');
  };
  return `#${ch(0)}${ch(2)}${ch(4)}`;
}

/** 边框色 'auto' = 与条色相似：浅色模式更深、深色模式更浅 */
export function resolveBorderColor(t: Task, theme: 'light' | 'dark'): string {
  if (t.borderColor !== 'auto') return t.borderColor;
  return theme === 'dark' ? lighten(t.color, 0.3) : darken(t.color, 0.25);
}

export function uid(): string {
  return globalThis.crypto?.randomUUID?.() ?? `id-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function clampRadius(r: number): number {
  return Math.min(1, Math.max(0, r));
}

/** 保证 start <= end、radius/borderWidth 合法 */
export function normalizeTask(t: Task): Task {
  const radius = clampRadius(t.radius);
  const borderWidth = Math.min(8, Math.max(0, t.borderWidth));
  const opacity = Math.min(1, Math.max(0.05, t.opacity));
  if (diffDays(t.end, t.start) < 0) {
    return { ...t, start: t.end, end: t.start, radius, borderWidth, opacity };
  }
  return { ...t, radius, borderWidth, opacity };
}

/** 自动排列比较器：开始时间 → 结束时间 → 名称 */
export function compareTasks(a: Task, b: Task): number {
  const s = diffDays(a.start, b.start);
  if (s !== 0) return s;
  const e = diffDays(a.end, b.end);
  if (e !== 0) return e;
  return a.name.localeCompare(b.name, undefined, { numeric: true });
}

export function sortTasks(tasks: Task[]): Task[] {
  return [...tasks].sort(compareTasks);
}

export function taskDurationDays(t: Task): number {
  return diffDays(t.end, t.start) + 1;
}

export function createTask(groupId: string, start: string, days = 3): Task {
  return {
    id: uid(),
    groupId,
    name: '新任务',
    start,
    end: addDaysISO(start, days - 1),
    color: TASK_COLORS[0],
    radius: 1,
    borderWidth: 1,
    borderColor: 'auto',
    fill: { ...DEFAULT_FILL },
    opacity: 1,
  };
}

export function createGroup(name: string): Group {
  return { id: uid(), name, collapsed: false, autoSort: false };
}

export function createProject(name: string): Project {
  return { id: uid(), name, groups: [], tasks: [] };
}

export function defaultTaskStart(): string {
  return todayISO();
}