import type { Group, Project, Task } from '@cinee/core';

export const GROUP_H = 32;
export const TASK_H = 36;
export const SIDEBAR_W = 260;
export const BAR_H = 24;

export type Row =
  | { type: 'group'; group: Group; y: number; h: number }
  | { type: 'task'; task: Task; y: number; h: number };

export function buildRows(project: Project): Row[] {
  const rows: Row[] = [];
  let y = 0;
  for (const g of project.groups) {
    rows.push({ type: 'group', group: g, y, h: GROUP_H });
    y += GROUP_H;
    if (!g.collapsed) {
      for (const t of project.tasks) {
        if (t.groupId !== g.id) continue;
        rows.push({ type: 'task', task: t, y, h: TASK_H });
        y += TASK_H;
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