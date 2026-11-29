import { exportFileName } from './filename';
import { isTauri, saveTextFile } from './desktop';

export interface LogEntry {
  time: string;
  level: 'info' | 'warn' | 'error';
  msg: string;
}

const LIMIT = 500;
let snapshot: LogEntry[] = [];
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

export function log(msg: string, level: LogEntry['level'] = 'info'): void {
  snapshot = [...snapshot, { time: new Date().toLocaleTimeString(), level, msg }].slice(-LIMIT);
  emit();
}

export function getLogs(): LogEntry[] {
  return snapshot;
}

export function subscribeLogs(fn: () => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function clearLogs(): void {
  snapshot = [];
  emit();
}

export async function exportLogs(): Promise<void> {
  const text = snapshot.map((e) => `[${e.time}] ${e.level.toUpperCase()} ${e.msg}`).join('\n');
  const name = exportFileName('Cinee Log', 'log');
  // 桌面端（尤其 macOS WKWebView）不支持 blob 锚点下载，走原生保存
  if (isTauri()) {
    await saveTextFile(name, text);
    return;
  }
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}