import { create } from 'zustand';
import {
  addDaysISO,
  clampPxPerDay,
  createGroup,
  createTask,
  diffDays,
  normalizeTask,
  todayISO,
} from '@cinee/core';
import type { Project, Task } from '@cinee/core';
import { seedProject } from './seed';

const STORAGE_KEY = 'cinee.project.v1';

function loadProject(): Project {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const p = JSON.parse(raw) as Project;
      if (Array.isArray(p.groups) && Array.isArray(p.tasks)) return p;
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

interface State {
  project: Project;
  selectedId: string | null;
  originISO: string;
  pxPerDay: number;
  select: (id: string | null) => void;
  setPxPerDay: (px: number) => void;
  setProjectName: (name: string) => void;
  addTask: (groupId: string, start?: string) => Task;
  updateTask: (id: string, patch: Partial<Task>) => void;
  deleteTask: (id: string) => void;
  addGroup: () => void;
  renameGroup: (id: string, name: string) => void;
  toggleGroup: (id: string) => void;
  deleteGroup: (id: string) => void;
  replaceProject: (p: Project) => void;
}

const initialProject = loadProject();

export const useStore = create<State>()((set) => ({
  project: initialProject,
  selectedId: null,
  originISO: originOf(initialProject),
  pxPerDay: 40,

  select: (id) => set({ selectedId: id }),
  setPxPerDay: (px) => set({ pxPerDay: clampPxPerDay(px) }),
  setProjectName: (name) => set((s) => ({ project: { ...s.project, name } })),

  addTask: (groupId, start) => {
    const task = createTask(groupId, start ?? todayISO());
    set((s) => ({
      project: { ...s.project, tasks: [...s.project.tasks, task] },
      originISO: diffDays(task.start, s.originISO) < 0 ? addDaysISO(task.start, -14) : s.originISO,
    }));
    return task;
  },

  updateTask: (id, patch) =>
    set((s) => {
      const tasks = s.project.tasks.map((t) => (t.id === id ? normalizeTask({ ...t, ...patch }) : t));
      const moved = tasks.find((t) => t.id === id);
      const originISO =
        moved && diffDays(moved.start, s.originISO) < 0 ? addDaysISO(moved.start, -14) : s.originISO;
      return { project: { ...s.project, tasks }, originISO };
    }),

  deleteTask: (id) =>
    set((s) => ({
      project: { ...s.project, tasks: s.project.tasks.filter((t) => t.id !== id) },
      selectedId: s.selectedId === id ? null : s.selectedId,
    })),

  addGroup: () =>
    set((s) => ({
      project: { ...s.project, groups: [...s.project.groups, createGroup(`分组 ${s.project.groups.length + 1}`)] },
    })),

  renameGroup: (id, name) =>
    set((s) => ({
      project: { ...s.project, groups: s.project.groups.map((g) => (g.id === id ? { ...g, name } : g)) },
    })),

  toggleGroup: (id) =>
    set((s) => ({
      project: {
        ...s.project,
        groups: s.project.groups.map((g) => (g.id === id ? { ...g, collapsed: !g.collapsed } : g)),
      },
    })),

  deleteGroup: (id) =>
    set((s) => ({
      project: {
        ...s.project,
        groups: s.project.groups.filter((g) => g.id !== id),
        tasks: s.project.tasks.filter((t) => t.groupId !== id),
      },
    })),

  replaceProject: (p) => set({ project: p, selectedId: null, originISO: originOf(p) }),
}));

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