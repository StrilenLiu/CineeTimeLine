import { create } from 'zustand';
import {
  addDaysISO,
  clampPxPerDay,
  createGroup,
  createTask,
  DEFAULT_FILL,
  diffDays,
  normalizeTask,
  sortTasks,
  todayISO,
} from '@cinee/core';
import type { Project, Task } from '@cinee/core';
import { seedProject } from './seed';
import { log } from './logger';
import { visibleTaskIds } from './rows';

const STORAGE_KEY = 'cinee.project.v1';
const HISTORY_LIMIT = 100;

function loadProject(): Project {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const p = JSON.parse(raw) as Project;
      if (Array.isArray(p.groups) && Array.isArray(p.tasks)) {
        // 旧版本数据迁移：补边框与自动排列默认值
        p.groups = p.groups.map((g) => ({ ...g, autoSort: g.autoSort ?? false }));
        p.tasks = p.tasks.map((t) => ({
          ...t,
          borderWidth: t.borderWidth ?? 0,
          borderColor: t.borderColor ?? 'auto',
          fill: t.fill ?? { ...DEFAULT_FILL },
          opacity: t.opacity ?? 1,
        }));
        return p;
      }
    }
  } catch {
    // 损坏的本地数据回退到示例
  }
  return seedProject();
}

function originOf(p: Project): string {
  const min = p.tasks.reduce<string | null>(
    (m, t) => (m === null || diffDays(t.start, m) < 0 ? t.start : m),
    null,
  );
  return addDaysISO(min ?? todayISO(), -14);
}

/** 保持组内任务在数组中的槽位，仅重排组内顺序 */
function sortGroupTasks(tasks: Task[], gid: string): Task[] {
  const slots: number[] = [];
  const groupTasks: Task[] = [];
  tasks.forEach((t, i) => {
    if (t.groupId === gid) {
      slots.push(i);
      groupTasks.push(t);
    }
  });
  const sorted = sortTasks(groupTasks);
  const out = [...tasks];
  slots.forEach((pos, k) => {
    out[pos] = sorted[k];
  });
  return out;
}

interface State {
  project: Project;
  selectedIds: string[];
  originISO: string;
  pxPerDay: number;
  past: Project[];
  future: Project[];
  select: (id: string, mode?: 'replace' | 'toggle' | 'range') => void;
  selectMany: (ids: string[], additive?: boolean) => void;
  clearSelection: () => void;
  setPxPerDay: (px: number) => void;
  setProjectName: (name: string) => void;
  addTask: (groupId: string, start?: string) => Task;
  updateTasks: (ids: string[], patch: Partial<Task>) => void;
  shiftTasks: (ids: string[], days: number) => void;
  deleteTasks: (ids: string[]) => void;
  addGroup: () => void;
  renameGroup: (id: string, name: string) => void;
  toggleGroup: (id: string) => void;
  deleteGroup: (id: string) => void;
  setAutoSort: (groupIds: string[], on: boolean) => void;
  sortGroupsOnce: (groupIds: string[]) => void;
  toggleAutoSortForSelection: () => void;
  reorderTask: (taskId: string, targetGroupId: string, beforeTaskId: string | null) => void;
  undo: () => void;
  redo: () => void;
  beginBatch: () => void;
  endBatch: (commit?: boolean) => void;
  replaceProject: (p: Project) => void;
  resetProject: () => void;
}

const initialProject = loadProject();

export const useStore = create<State>()((set, get) => {
  let batch: { project: Project; originISO: string } | null = null;

  /** 所有项目变更走这里：批处理中不记历史，否则压入撤销栈 */
  const apply = (fn: (p: Project) => Project, withOrigin = false) =>
    set((s) => {
      const next = fn(s.project);
      const base = batch
        ? { project: next }
        : { project: next, past: [...s.past, s.project].slice(-HISTORY_LIMIT), future: [] as Project[] };
      const originISO =
        withOrigin && next.tasks.some((t) => diffDays(t.start, s.originISO) < 0)
          ? addDaysISO(next.tasks.reduce((m, t) => (diffDays(t.start, m) < 0 ? t.start : m), next.tasks[0].start), -14)
          : s.originISO;
      return { ...base, originISO };
    });

  return {
    project: initialProject,
    selectedIds: [],
    originISO: originOf(initialProject),
    pxPerDay: 40,
    past: [],
    future: [],

    select: (id, mode = 'replace') =>
      set((s) => {
        if (mode === 'toggle') {
          return {
            selectedIds: s.selectedIds.includes(id)
              ? s.selectedIds.filter((x) => x !== id)
              : [...s.selectedIds, id],
          };
        }
        if (mode === 'range') {
          const order = visibleTaskIds(s.project);
          const anchor = s.selectedIds[s.selectedIds.length - 1] ?? id;
          const a = order.indexOf(anchor);
          const b = order.indexOf(id);
          if (a < 0 || b < 0) return { selectedIds: [id] };
          const [lo, hi] = a < b ? [a, b] : [b, a];
          return { selectedIds: order.slice(lo, hi + 1) };
        }
        return { selectedIds: [id] };
      }),

    selectMany: (ids, additive = false) =>
      set((s) => ({ selectedIds: additive ? [...new Set([...s.selectedIds, ...ids])] : ids })),

    clearSelection: () => set({ selectedIds: [] }),
    setPxPerDay: (px) => set({ pxPerDay: clampPxPerDay(px) }),
    setProjectName: (name) => apply((p) => ({ ...p, name })),

    addTask: (groupId, start) => {
      const task = createTask(groupId, start ?? todayISO());
      apply((p) => {
        let tasks = [...p.tasks, task];
        if (p.groups.find((g) => g.id === groupId)?.autoSort) tasks = sortGroupTasks(tasks, groupId);
        return { ...p, tasks };
      }, true);
      set({ selectedIds: [task.id] });
      log(`新建任务「${task.name}」 ${task.start} ~ ${task.end}`);
      return task;
    },

    updateTasks: (ids, patch) => {
      const idSet = new Set(ids);
      apply((p) => {
        let tasks = p.tasks.map((t) => (idSet.has(t.id) ? normalizeTask({ ...t, ...patch }) : t));
        const affected = new Set(tasks.filter((t) => idSet.has(t.id)).map((t) => t.groupId));
        for (const gid of affected) {
          if (p.groups.find((g) => g.id === gid)?.autoSort) tasks = sortGroupTasks(tasks, gid);
        }
        return { ...p, tasks };
      }, true);
    },

    shiftTasks: (ids, days) => {
      const idSet = new Set(ids);
      apply((p) => {
        let tasks = p.tasks.map((t) =>
          idSet.has(t.id)
            ? normalizeTask({ ...t, start: addDaysISO(t.start, days), end: addDaysISO(t.end, days) })
            : t,
        );
        const affected = new Set(tasks.filter((t) => idSet.has(t.id)).map((t) => t.groupId));
        for (const gid of affected) {
          if (p.groups.find((g) => g.id === gid)?.autoSort) tasks = sortGroupTasks(tasks, gid);
        }
        return { ...p, tasks };
      }, true);
    },

    deleteTasks: (ids) => {
      const idSet = new Set(ids);
      apply((p) => ({ ...p, tasks: p.tasks.filter((t) => !idSet.has(t.id)) }));
      set((s) => ({ selectedIds: s.selectedIds.filter((id) => !idSet.has(id)) }));
      log(`删除 ${ids.length} 个任务`);
    },

    addGroup: () =>
      apply((p) => ({ ...p, groups: [...p.groups, createGroup(`分组 ${p.groups.length + 1}`)] })),

    renameGroup: (id, name) =>
      apply((p) => ({ ...p, groups: p.groups.map((g) => (g.id === id ? { ...g, name } : g)) })),

    toggleGroup: (id) =>
      apply((p) => ({
        ...p,
        groups: p.groups.map((g) => (g.id === id ? { ...g, collapsed: !g.collapsed } : g)),
      })),

    deleteGroup: (id) => {
      apply((p) => ({
        ...p,
        groups: p.groups.filter((g) => g.id !== id),
        tasks: p.tasks.filter((t) => t.groupId !== id),
      }));
      set((s) => ({
        selectedIds: s.selectedIds.filter((id) => get().project.tasks.some((t) => t.id === id)),
      }));
      log('删除分组');
    },

    setAutoSort: (groupIds, on) => {
      const idSet = new Set(groupIds);
      apply((p) => ({
        ...p,
        groups: p.groups.map((g) => (idSet.has(g.id) ? { ...g, autoSort: on } : g)),
        tasks: on ? groupIds.reduce((ts, gid) => sortGroupTasks(ts, gid), p.tasks) : p.tasks,
      }));
      log(`${on ? '开启' : '关闭'}自动排列（${groupIds.length} 个组）`);
    },

    sortGroupsOnce: (groupIds) => {
      apply((p) => ({ ...p, tasks: groupIds.reduce((ts, gid) => sortGroupTasks(ts, gid), p.tasks) }));
      log(`排序 ${groupIds.length} 个组（一次性）`);
    },

    toggleAutoSortForSelection: () => {
      const s = get();
      const gids = s.selectedIds.length
        ? [
            ...new Set(
              s.selectedIds
                .map((id) => s.project.tasks.find((t) => t.id === id)?.groupId)
                .filter((g): g is string => !!g),
            ),
          ]
        : s.project.groups.map((g) => g.id);
      if (!gids.length) return;
      const allOn = gids.every((gid) => s.project.groups.find((g) => g.id === gid)?.autoSort);
      s.setAutoSort(gids, !allOn);
    },

    reorderTask: (taskId, targetGroupId, beforeTaskId) => {
      apply((p) => {
        const task = p.tasks.find((t) => t.id === taskId);
        if (!task) return p;
        const without = p.tasks.filter((t) => t.id !== taskId);
        const moved = { ...task, groupId: targetGroupId };
        let insertAt = without.length;
        if (beforeTaskId) {
          const i = without.findIndex((t) => t.id === beforeTaskId);
          if (i >= 0) insertAt = i;
        } else {
          for (let i = without.length - 1; i >= 0; i--) {
            if (without[i].groupId === targetGroupId) {
              insertAt = i + 1;
              break;
            }
          }
        }
        return { ...p, tasks: [...without.slice(0, insertAt), moved, ...without.slice(insertAt)] };
      });
      log('调整任务顺序');
    },

    undo: () => {
      const s = get();
      if (!s.past.length) return;
      const prev = s.past[s.past.length - 1];
      set({
        project: prev,
        past: s.past.slice(0, -1),
        future: [s.project, ...s.future].slice(0, HISTORY_LIMIT),
        selectedIds: s.selectedIds.filter((id) => prev.tasks.some((t) => t.id === id)),
        originISO: originOf(prev),
      });
      log('撤销');
    },

    redo: () => {
      const s = get();
      if (!s.future.length) return;
      const next = s.future[0];
      set({
        project: next,
        future: s.future.slice(1),
        past: [...s.past, s.project].slice(-HISTORY_LIMIT),
        selectedIds: s.selectedIds.filter((id) => next.tasks.some((t) => t.id === id)),
        originISO: originOf(next),
      });
      log('重做');
    },

    beginBatch: () => {
      if (!batch) batch = { project: get().project, originISO: get().originISO };
    },

    endBatch: (commit = true) => {
      const b = batch;
      batch = null;
      if (!b) return;
      const cur = get();
      if (cur.project === b.project) return;
      if (commit) {
        set((s) => ({ past: [...s.past, b.project].slice(-HISTORY_LIMIT), future: [] }));
      } else {
        set({ project: b.project, originISO: b.originISO });
      }
    },

    replaceProject: (p) => {
      set({ project: p, selectedIds: [], originISO: originOf(p), past: [], future: [] });
      log(`导入项目「${p.name}」（${p.tasks.length} 个任务）`);
    },

    resetProject: () => {
      const p: Project = { id: crypto.randomUUID(), name: '默认项目', groups: [], tasks: [] };
      set({ project: p, selectedIds: [], originISO: originOf(p), past: [], future: [] });
      log('清空重置项目');
    },
  };
});

let saveTimer: ReturnType<typeof setTimeout> | undefined;
useStore.subscribe((s, prev) => {
  if (s.project === prev.project) return;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(s.project));
    } catch {
      // 存储满时静默失败，不影响编辑
    }
  }, 300);
});