import type { Group, Project, Task } from '@cinee/core';

export const GROUP_H = 32;

export function barHeight(rowHeight: number): number {
  return Math.max(12, rowHeight - 12);
}

export type Row =
  | { type: 'group'; group: Group; y: number; h: number }
  | { type: 'task'; task: Task; y: number; h: number };

export function buildRows(project: Project, taskRowH: number): Row[] {
  const rows: Row[] = [];
  let y = 0;
  for (const g of project.groups) {
    rows.push({ type: 'group', group: g, y, h: GROUP_H });
    y += GROUP_H;
    if (!g.collapsed) {
      for (const t of project.tasks) {
        if (t.groupId !== g.id) continue;
        rows.push({ type: 'task', task: t, y, h: taskRowH });
        y += taskRowH;
      }
    }
  }
  return rows;
}

export function rowAtY(rows: Row[], y: number): Row | undefined {
  return rows.find((r) => y >= r.y && y < r.y + r.h);
}

export function bodyHeight(rows: Row[]): number {
  const last = rows[rows.length - 1];
  return last ? last.y + last.h : 0;
}

/** 可见任务顺序（用于 Shift 范围选择） */
export function visibleTaskIds(project: Project): string[] {
  const ids: string[] = [];
  for (const g of project.groups) {
    if (g.collapsed) continue;
    for (const t of project.tasks) {
      if (t.groupId === g.id) ids.push(t.id);
    }
  }
  return ids;
}