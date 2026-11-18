import { addDaysISO, diffDays, todayISO } from './time';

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
}

export interface Group {
  id: string;
  name: string;
  collapsed: boolean;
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

export function uid(): string {
  return globalThis.crypto?.randomUUID?.() ?? `id-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function clampRadius(r: number): number {
  return Math.min(1, Math.max(0, r));
}

/** 保证 start <= end、radius 合法 */
export function normalizeTask(t: Task): Task {
  const radius = clampRadius(t.radius);
  if (diffDays(t.end, t.start) < 0) {
    return { ...t, start: t.end, end: t.start, radius };
  }
  return { ...t, radius };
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
  };
}

export function createGroup(name: string): Group {
  return { id: uid(), name, collapsed: false };
}

export function createProject(name: string): Project {
  return { id: uid(), name, groups: [], tasks: [] };
}

export function defaultTaskStart(): string {
  return todayISO();
}