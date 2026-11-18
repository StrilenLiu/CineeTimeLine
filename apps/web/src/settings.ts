import { create } from 'zustand';
import type { Lang } from '@cinee/core';

export type Theme = 'light' | 'dark' | 'system';

export interface Settings {
  lang: Lang;
  theme: Theme;
  rowHeight: number;
  showRowLines: boolean;
  sidebarWidth: number;
}

const KEY = 'cinee.settings.v1';

const DEFAULTS: Settings = {
  lang: 'zh',
  theme: 'system',
  rowHeight: 36,
  showRowLines: true,
  sidebarWidth: 260,
};

function load(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...DEFAULTS, ...(JSON.parse(raw) as Partial<Settings>) };
  } catch {
    // 损坏配置回退默认
  }
  return DEFAULTS;
}

interface SettingsState extends Settings {
  set: (patch: Partial<Settings>) => void;
}

export const useSettings = create<SettingsState>()((set) => ({
  ...load(),
  set: (patch) => set(patch),
}));

let timer: ReturnType<typeof setTimeout> | undefined;
useSettings.subscribe((s) => {
  clearTimeout(timer);
  timer = setTimeout(() => {
    try {
      const { lang, theme, rowHeight, showRowLines, sidebarWidth } = s;
      localStorage.setItem(KEY, JSON.stringify({ lang, theme, rowHeight, showRowLines, sidebarWidth }));
    } catch {
      // 存储失败不影响使用
    }
  }, 300);
});

export function resolveTheme(theme: Theme): 'light' | 'dark' {
  if (theme !== 'system') return theme;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}