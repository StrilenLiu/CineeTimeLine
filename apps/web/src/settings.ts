import { create } from 'zustand';
import type { Lang } from '@cinee/core';

export type Theme = 'light' | 'dark' | 'system';

export type BindingAction = 'undo' | 'redo' | 'save' | 'selectAll' | 'delete' | 'deselect';

export const DEFAULT_BINDINGS: Record<BindingAction, string> = {
  undo: 'Ctrl+Z',
  redo: 'Ctrl+Shift+Z',
  save: 'Ctrl+S',
  selectAll: 'Ctrl+A',
  delete: 'Delete',
  deselect: 'Escape',
};

export function comboFromEvent(e: KeyboardEvent): string {
  const parts: string[] = [];
  if (e.ctrlKey || e.metaKey) parts.push('Ctrl');
  if (e.altKey) parts.push('Alt');
  if (e.shiftKey) parts.push('Shift');
  let k = e.key;
  if (k === ' ') k = 'Space';
  else if (k.length === 1) k = k.toUpperCase();
  parts.push(k);
  return parts.join('+');
}

export interface Settings {
  lang: Lang;
  theme: Theme;
  rowHeight: number;
  showRowLines: boolean;
  sidebarWidth: number;
  bindings: Record<BindingAction, string>;
  dragSnap: boolean;
  projectNameAlign: 'left' | 'center' | 'right';
  showWeekday: boolean;
  dateFormat: 'long' | 'iso' | 'short';
}

const KEY = 'cinee.settings.v1';

const DEFAULTS: Settings = {
  lang: 'zh',
  theme: 'system',
  rowHeight: 32,
  showRowLines: false,
  sidebarWidth: 260,
  bindings: { ...DEFAULT_BINDINGS },
  dragSnap: false,
  projectNameAlign: 'center',
  showWeekday: true,
  dateFormat: 'long',
};

function load(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<Settings>;
      return { ...DEFAULTS, ...p, bindings: { ...DEFAULT_BINDINGS, ...(p.bindings ?? {}) } };
    }
  } catch {
    // 损坏配置回退默认
  }
  return DEFAULTS;
}

interface SettingsState extends Settings {
  /** 正在录入快捷键的动作（不持久化） */
  listening: BindingAction | null;
  set: (patch: Partial<Settings>) => void;
  setListening: (a: BindingAction | null) => void;
}

export const useSettings = create<SettingsState>()((set) => ({
  ...load(),
  listening: null,
  set: (patch) => set(patch),
  setListening: (a) => set({ listening: a }),
}));

let timer: ReturnType<typeof setTimeout> | undefined;
useSettings.subscribe((s) => {
  clearTimeout(timer);
  timer = setTimeout(() => {
    try {
      const { lang, theme, rowHeight, showRowLines, sidebarWidth, bindings, dragSnap, projectNameAlign, showWeekday, dateFormat } = s;
      localStorage.setItem(KEY, JSON.stringify({ lang, theme, rowHeight, showRowLines, sidebarWidth, bindings, dragSnap, projectNameAlign, showWeekday, dateFormat }));
    } catch {
      // 存储失败不影响使用
    }
  }, 300);
});

export function resolveTheme(theme: Theme): 'light' | 'dark' {
  if (theme !== 'system') return theme;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}